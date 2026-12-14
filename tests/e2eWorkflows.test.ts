import { beforeAll, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { createApp } from '../server/src/app';
import { db } from '../server/src/db/database';
import { inventoryStore } from '../server/src/db/inventoryStore';
import { loyaltyStore } from '../server/src/db/loyaltyStore';
import { seedDatabase } from '../server/src/db/seed';
import { supportStore } from '../server/src/db/supportStore';
import { vendorStore } from '../server/src/db/vendorStore';
import type { Product } from '../shared/types/product';
import { invokeApp } from './helpers/invokeApp';

describe('Enterprise Multi-Actor E2E Workflows', () => {
  let app: Express;
  let adminToken: string;
  let customerToken: string;
  let product: Product;

  beforeAll(async () => {
    inventoryStore.reset();
    loyaltyStore.reset();
    supportStore.reset();
    vendorStore.reset();
    await seedDatabase(db, true);
    app = createApp();

    const adminLogin = await invokeApp(app, 'POST', '/api/v1/auth/login', {
      body: { email: 'admin@oppenheimer.com', password: 'password123' },
    });
    expect(adminLogin.status).toBe(200);
    adminToken = (adminLogin.body as { data: { token: string } }).data.token;

    const reg = await invokeApp(app, 'POST', '/api/v1/auth/register', {
      body: {
        name: 'Workflow Tester',
        email: 'workflow-tester@example.com',
        password: 'StrongPassword123!',
      },
    });
    expect(reg.status).toBe(201);
    customerToken = (reg.body as { data: { token: string } }).data.token;

    const catalog = await invokeApp(app, 'GET', '/api/v1/products?limit=5');
    product = (catalog.body as { data: { products: Product[] } }).data.products[0];
    expect(product).toBeDefined();
  });

  it('enforces RBAC on admin, inventory, and vendor management routes', async () => {
    const adminAnalytics = await invokeApp(app, 'GET', '/api/v1/admin/analytics', {
      headers: { authorization: `Bearer ${customerToken}` },
    });
    expect(adminAnalytics.status).toBe(403);

    const invWarehouses = await invokeApp(app, 'GET', '/api/v1/inventory/warehouses', {
      headers: { authorization: `Bearer ${customerToken}` },
    });
    expect(invWarehouses.status).toBe(403);

    const unauthMe = await invokeApp(app, 'GET', '/api/v1/auth/me');
    expect(unauthMe.status).toBe(401);
  });

  it('completes payment intent confirmation, review moderation, order delivery, and refund flow', async () => {
    const intentRes = await invokeApp(app, 'POST', '/api/v1/payments/intents', {
      headers: { authorization: `Bearer ${customerToken}` },
      body: {
        amount: product.basePrice,
        currency: 'USD',
        method: 'credit_card',
      },
    });
    expect(intentRes.status).toBe(201);
    const intentId = (intentRes.body as { data: { id: string } }).data.id;

    const confirmRes = await invokeApp(
      app,
      'POST',
      `/api/v1/payments/intents/${intentId}/confirm`,
      {
        headers: { authorization: `Bearer ${customerToken}` },
        body: { cardLastFour: '1111', cardBrand: 'visa' },
      }
    );
    expect(confirmRes.status).toBe(200);
    expect((confirmRes.body as { data: { status: string } }).data.status).toBe('succeeded');

    const orderRes = await invokeApp(app, 'POST', '/api/v1/orders', {
      headers: { authorization: `Bearer ${customerToken}` },
      body: {
        items: [
          {
            id: 'ci-wf-1',
            productId: product.id,
            product,
            unitPrice: product.basePrice,
            quantity: 1,
            totalPrice: product.basePrice,
          },
        ],
        shippingAddress: {
          fullName: 'Workflow Tester',
          email: 'workflow-tester@example.com',
          phone: '4155550142',
          street: '500 Mission St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        shippingMethodId: 'express',
        paymentMethod: 'credit_card',
      },
    });
    expect(orderRes.status).toBe(201);
    const order = (orderRes.body as { data: { id: string; totalAmount: number } }).data;

    // Review & Admin reply
    const revRes = await invokeApp(app, 'POST', '/api/v1/reviews', {
      headers: { authorization: `Bearer ${customerToken}` },
      body: {
        productId: product.id,
        rating: 5,
        title: 'Solid build quality',
        comment: 'Delivered quickly and works flawlessly out of the box.',
      },
    });
    expect(revRes.status).toBe(201);
    const reviewId = (revRes.body as { data: { id: string } }).data.id;

    const helpfulRes = await invokeApp(app, 'POST', `/api/v1/reviews/${reviewId}/helpful`);
    expect(helpfulRes.status).toBe(200);

    const replyRes = await invokeApp(app, 'POST', `/api/v1/reviews/${reviewId}/reply`, {
      headers: { authorization: `Bearer ${adminToken}` },
      body: { message: 'Thank you for choosing Oppenheimer Store!' },
    });
    expect(replyRes.status).toBe(200);

    // Advance order status & process refund
    for (const status of ['processing', 'shipped', 'delivered']) {
      const stepRes = await invokeApp(app, 'PUT', `/api/v1/admin/orders/${order.id}/status`, {
        headers: { authorization: `Bearer ${adminToken}` },
        body: { status },
      });
      expect(stepRes.status).toBe(200);
    }

    const refundReq = await invokeApp(app, 'POST', '/api/v1/payments/refunds', {
      headers: { authorization: `Bearer ${customerToken}` },
      body: {
        orderId: order.id,
        reason: 'Ordered duplicate unit by mistake',
        amount: order.totalAmount,
      },
    });
    expect(refundReq.status).toBe(201);
    const refundId = (refundReq.body as { data: { id: string } }).data.id;

    const refundProcess = await invokeApp(
      app,
      'PUT',
      `/api/v1/payments/refunds/${refundId}/process`,
      {
        headers: { authorization: `Bearer ${adminToken}` },
        body: { decision: 'approved', notes: 'Approved via E2E workflow' },
      }
    );
    expect(refundProcess.status).toBe(200);
    expect((refundProcess.body as { data: { status: string } }).data.status).toBe('processed');
  });

  it('completes vendor onboarding payout and warehouse stock adjustment workflow', async () => {
    const applyRes = await invokeApp(app, 'POST', '/api/v1/vendors/apply', {
      headers: { authorization: `Bearer ${customerToken}` },
      body: {
        companyName: 'Cobalt Acoustics LLC',
        taxId: '94-9991112',
        businessType: 'llc',
        storeName: 'Cobalt Acoustics',
        description: 'Reference acoustic studio monitors and cables.',
        contactEmail: 'ops@cobaltacoustics.example.com',
        contactPhone: '4155550190',
        address: '88 Townsend St, San Francisco, CA',
      },
    });
    expect(applyRes.status).toBe(201);
    const vendorId = (applyRes.body as { data: { id: string } }).data.id;

    const approveRes = await invokeApp(app, 'PUT', `/api/v1/vendors/${vendorId}/status`, {
      headers: { authorization: `Bearer ${adminToken}` },
      body: { status: 'active' },
    });
    expect(approveRes.status).toBe(200);

    const payoutRes = await invokeApp(app, 'POST', `/api/v1/vendors/${vendorId}/payout`, {
      headers: { authorization: `Bearer ${adminToken}` },
      body: { grossSales: 2500, orderCount: 12 },
    });
    expect(payoutRes.status).toBe(201);

    const invList = await invokeApp(app, 'GET', '/api/v1/inventory/items', {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(invList.status).toBe(200);
    const firstItem = (invList.body as { data: { id: string; quantityOnHand: number }[] }).data[0];

    const adjRes = await invokeApp(app, 'POST', `/api/v1/inventory/items/${firstItem.id}/adjust`, {
      headers: { authorization: `Bearer ${adminToken}` },
      body: { quantityChange: 15, type: 'manual_adjustment', notes: 'E2E cycle count' },
    });
    expect(adjRes.status).toBe(200);
    expect((adjRes.body as { data: { quantityOnHand: number } }).data.quantityOnHand).toBe(
      firstItem.quantityOnHand + 15
    );
  });
});
