import { describe, it, expect, beforeAll } from 'vitest';
import { Express } from 'express';
import { createApp } from '../server/src/app';
import { seedDatabase } from '../server/src/db/seed';
import { db } from '../server/src/db/database';
import { inventoryStore } from '../server/src/db/inventoryStore';
import { loyaltyStore } from '../server/src/db/loyaltyStore';
import { supportStore } from '../server/src/db/supportStore';
import { vendorStore } from '../server/src/db/vendorStore';
import { invokeApp } from './helpers/invokeApp';
import type { Product } from '../shared/types/product';

describe('Full Enterprise API Integration Suite', () => {
  let app: Express;

  beforeAll(async () => {
    inventoryStore.reset();
    loyaltyStore.reset();
    supportStore.reset();
    vendorStore.reset();
    await seedDatabase(db, true);
    app = createApp();
  });

  it('executes complete storefront, loyalty, support, and admin workflow over HTTP routes', async () => {
    // 1. Register a fresh customer
    const reg = await invokeApp(app, 'POST', '/api/v1/auth/register', {
      body: { name: 'E2E Buyer', email: 'e2ebuyer@example.com', password: 'StrongPassword123!' },
    });
    expect(reg.status).toBe(201);
    const customerToken = (reg.body as { data: { token: string } }).data.token;

    // 2. Browse catalog and fetch product by slug
    const catalog = await invokeApp(app, 'GET', '/api/v1/products?search=SoundPro&limit=5');
    expect(catalog.status).toBe(200);
    const product = (catalog.body as { data: { products: Product[] } }).data.products[0];
    expect(product).toBeDefined();

    // 3. Validate coupon & cart quote
    const quote = await invokeApp(app, 'POST', '/api/v1/cart/quote', {
      body: { itemsSubtotal: product.basePrice, couponCode: 'WELCOME10', shippingMethodId: 'standard', stateCode: 'CA' },
    });
    expect(quote.status).toBe(200);
    expect((quote.body as { data: { grandTotal: number } }).data.grandTotal).toBeGreaterThan(0);

    // 4. Place order as authenticated user
    const orderRes = await invokeApp(app, 'POST', '/api/v1/orders', {
      headers: { authorization: `Bearer ${customerToken}` },
      body: {
        items: [{
          id: 'ci-e2e',
          productId: product.id,
          product,
          unitPrice: product.basePrice,
          quantity: 1,
          totalPrice: product.basePrice,
        }],
        shippingAddress: {
          fullName: 'E2E Buyer',
          email: 'e2ebuyer@example.com',
          phone: '5551234567',
          street: '100 Market St',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
        },
        shippingMethodId: 'standard',
        couponCode: 'WELCOME10',
        paymentMethod: 'paypal',
      },
    });
    expect(orderRes.status).toBe(201);
    const order = (orderRes.body as { data: { id: string; orderNumber: string } }).data;

    // 5. Verify loyalty points accrued from checkout and redeem reward
    const loyaltyRes = await invokeApp(app, 'GET', '/api/v1/loyalty/account', {
      headers: { authorization: `Bearer ${customerToken}` },
    });
    expect(loyaltyRes.status).toBe(200);
    expect((loyaltyRes.body as { data: { pointsBalance: number } }).data.pointsBalance).toBeGreaterThan(1000);

    const redeemRes = await invokeApp(app, 'POST', '/api/v1/loyalty/redeem', {
      headers: { authorization: `Bearer ${customerToken}` },
      body: { rewardId: 'rew-5off' },
    });
    expect(redeemRes.status).toBe(200);

    // 6. Open support ticket
    const ticketRes = await invokeApp(app, 'POST', '/api/v1/support/tickets', {
      headers: { authorization: `Bearer ${customerToken}` },
      body: {
        subject: 'Invoice inquiry',
        message: 'Need VAT invoice attached',
        category: 'billing',
        orderId: order.id,
      },
    });
    expect(ticketRes.status).toBe(201);

    // 7. Admin login, analytics, fulfillment, and CSV export
    const adminLogin = await invokeApp(app, 'POST', '/api/v1/auth/login', {
      body: { email: 'admin@oppenheimer.com', password: 'password123' },
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = (adminLogin.body as { data: { token: string } }).data.token;

    const analyticsRes = await invokeApp(app, 'GET', '/api/v1/admin/analytics', {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(analyticsRes.status).toBe(200);

    const allocRes = await invokeApp(app, 'POST', `/api/v1/fulfillment/orders/${order.id}/allocate`, {
      headers: { authorization: `Bearer ${adminToken}` },
      body: { service: 'standard', carrier: 'FEDEX' },
    });
    expect(allocRes.status).toBe(201);

    const csvRes = await invokeApp(app, 'GET', '/api/v1/admin/export/orders.csv', {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(csvRes.status).toBe(200);
    expect(String(csvRes.body)).toContain(order.orderNumber);

    // 8. Public OpenAPI spec & vendor storefronts
    const docsRes = await invokeApp(app, 'GET', '/api/v1/docs');
    expect(docsRes.status).toBe(200);

    const vendorsRes = await invokeApp(app, 'GET', '/api/v1/vendors');
    expect(vendorsRes.status).toBe(200);
    expect((vendorsRes.body as { data: unknown[] }).data.length).toBeGreaterThanOrEqual(2);
  });
});
