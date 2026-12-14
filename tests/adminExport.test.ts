import { describe, it, expect, beforeEach } from 'vitest';
import { AdminService } from '../server/src/services/adminService';
import { db } from '../server/src/db/database';
import { ValidationError } from '../shared/errors/AppError';

describe('AdminService Analytics Range & CSV Export', () => {
  beforeEach(() => {
    db.reset();
    db.createProduct({
      id: 'p-1', slug: 'item-1', title: 'Headphones, Pro', description: '', basePrice: 199.99,
      categoryId: 'c1', categoryName: 'Electronics', brandId: 'b1', brandName: 'Apex',
      images: [], thumbnail: '', rating: 4.9, reviewCount: 10, inStock: true, stockQuantity: 15,
      tags: [], variants: [], attributes: [], createdAt: '', updatedAt: '',
    });
    db.createOrder({
      id: 'ord-1', orderNumber: 'OPP-901', userId: 'u-1', customerName: '=SUM(1,2)', customerEmail: 'a@b.com',
      items: [],
      shippingAddress: { fullName: 'A', email: 'a@b.com', phone: '555', street: '1', city: 'SF', state: 'CA', postalCode: '94107', country: 'US' },
      shippingMethod: 'standard',
      paymentDetails: { method: 'paypal', transactionId: 'tx', status: 'paid' },
      subtotal: 100, discountAmount: 0, shippingFee: 0, taxAmount: 8, totalAmount: 108,
      status: 'delivered', createdAt: '2026-08-10T10:00:00.000Z', updatedAt: '2026-08-10T10:00:00.000Z',
    });
  });

  it('computes analytics over date range and validates invalid dates', () => {
    const inside = AdminService.getAnalyticsByDateRange('2026-08-01T00:00:00Z', '2026-08-31T23:59:59Z');
    expect(inside.totalOrders).toBe(1);
    expect(inside.totalRevenue).toBe(108);

    const outside = AdminService.getAnalyticsByDateRange('2026-01-01T00:00:00Z', '2026-02-01T00:00:00Z');
    expect(outside.totalOrders).toBe(0);

    expect(() => AdminService.getAnalyticsByDateRange('not-a-date')).toThrow(ValidationError);
  });

  it('exports orders and products CSV with formula-injection neutralization and quoting', () => {
    const ordersCsv = AdminService.exportOrdersCsv();
    expect(ordersCsv).toContain('OrderNumber,CustomerName');
    expect(ordersCsv).toContain("'=SUM(1,2)");

    const productsCsv = AdminService.exportProductsCsv();
    expect(productsCsv).toContain('"Headphones, Pro"');
  });
});
