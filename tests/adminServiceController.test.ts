import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';
import {
  getDashboardAnalytics,
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
  getAllCustomersAdmin,
  getLowStockAlertsAdmin,
} from '../server/src/controllers/adminController';
import { db } from '../server/src/db/database';
import { ValidationError } from '../shared/errors/AppError';
import { AdminService } from '../server/src/services/adminService';

function mockRes() {
  const res: Partial<Response> & { statusCode: number; body?: unknown } = { statusCode: 200 };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res as Response;
  });
  res.json = vi.fn((payload: unknown) => {
    res.body = payload;
    return res as Response;
  });
  return res as Response & { statusCode: number; body?: unknown };
}

describe('AdminService & AdminController', () => {
  beforeEach(() => {
    db.reset();
    db.createUser(
      {
        id: 'u-1', email: 'alex@example.com', name: 'Alex', role: 'customer',
        addresses: [], wishlistProductIds: [], createdAt: '',
      },
      'hash'
    );
    db.createProduct({
      id: 'p-low', slug: 'low', title: 'Low Stock Item', description: '', basePrice: 40,
      categoryId: 'cat-1', categoryName: 'Home', brandId: 'b-1', brandName: 'Lumina',
      images: [], thumbnail: '', rating: 4.5, reviewCount: 1, inStock: true, stockQuantity: 4,
      tags: [], variants: [], attributes: [], createdAt: '', updatedAt: '',
    });
    db.createOrder({
      id: 'ord-1', orderNumber: 'OPP-1001', userId: 'u-1', customerName: 'Alex', customerEmail: 'alex@example.com',
      items: [{ id: 'oi-1', productId: 'p-low', productTitle: 'Low Stock Item', productImage: '', unitPrice: 40, quantity: 1, totalPrice: 40 }],
      shippingAddress: { fullName: 'Alex', email: 'alex@example.com', phone: '555', street: '1', city: 'SF', state: 'CA', postalCode: '94107', country: 'US' },
      shippingMethod: 'standard',
      paymentDetails: { method: 'paypal', transactionId: 'tx-1', status: 'paid' },
      subtotal: 40, discountAmount: 0, shippingFee: 10, taxAmount: 3.2, totalAmount: 53.2,
      status: 'processing', createdAt: '2026-08-01T00:00:00Z', updatedAt: '2026-08-01T00:00:00Z',
    });
  });

  it('returns live analytics, customer lifetime spend, and low-stock alerts', async () => {
    const anaRes = mockRes();
    await getDashboardAnalytics({} as Request, anaRes);
    const data = (anaRes.body as { data: { metrics: { totalRevenue: number }; lowStockCount: number } }).data;
    expect(data.metrics.totalRevenue).toBe(53.2);
    expect(data.lowStockCount).toBe(1);

    const custRes = mockRes();
    await getAllCustomersAdmin({} as Request, custRes);
    const customers = (custRes.body as { data: { orderCount: number; totalSpent: number }[] }).data;
    expect(customers[0].orderCount).toBe(1);
    expect(customers[0].totalSpent).toBe(53.2);

    const lowRes = mockRes();
    await getLowStockAlertsAdmin({ query: { threshold: '10' } } as unknown as Request, lowRes);
    expect((lowRes.body as { data: unknown[] }).data).toHaveLength(1);
  });

  it('validates order status transitions cleanly', async () => {
    const updRes = mockRes();
    await updateOrderStatusAdmin(
      { params: { id: 'ord-1' }, body: { status: 'shipped', trackingNumber: 'TRK-777' } } as unknown as Request,
      updRes
    );
    expect((updRes.body as { data: { status: string; trackingNumber: string } }).data.status).toBe('shipped');

    const ordRes = mockRes();
    await getAllOrdersAdmin({ query: { status: 'shipped' } } as unknown as Request, ordRes);
    expect((ordRes.body as { data: unknown[] }).data).toHaveLength(1);

    expect(() => AdminService.updateOrderStatus('ord-1', 'pending')).toThrow(ValidationError);
  });
});
