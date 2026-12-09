import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Response } from 'express';
import {
  createOrder,
  getOrderById,
  getMyOrders,
  cancelOrder,
  getOrderReceipt,
} from '../server/src/controllers/orderController';
import { AuthenticatedRequest } from '../server/src/middleware/auth';
import { db } from '../server/src/db/database';
import type { Product } from '../shared/types/product';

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

const prod: Product = {
  id: 'p-1', slug: 'item', title: 'Item', description: '', basePrice: 60,
  categoryId: 'cat-1', categoryName: 'Home', brandId: 'b-1', brandName: 'Lumina',
  images: [], thumbnail: '/img.png', rating: 4.5, reviewCount: 2, inStock: true, stockQuantity: 10,
  tags: [], variants: [], attributes: [], createdAt: '', updatedAt: '',
};

describe('OrderController', () => {
  beforeEach(() => {
    db.reset();
    db.createProduct({ ...prod });
  });

  it('creates order, retrieves receipt, lists user orders, and cancels', async () => {
    const user = {
      id: 'usr-1', email: 'alex@example.com', name: 'Alex', role: 'customer' as const,
      addresses: [], wishlistProductIds: [], createdAt: '',
    };

    const cRes = mockRes();
    await createOrder(
      {
        user,
        body: {
          items: [{ id: 'ci-1', productId: 'p-1', product: prod, unitPrice: 60, quantity: 2, totalPrice: 120 }],
          shippingAddress: {
            fullName: 'Alex', email: 'alex@example.com', phone: '5551234567',
            street: '1 Main', city: 'Austin', state: 'TX', postalCode: '78701', country: 'US',
          },
          shippingMethodId: 'standard',
          paymentMethod: 'paypal',
        },
      } as unknown as AuthenticatedRequest,
      cRes
    );
    expect(cRes.statusCode).toBe(201);
    const createdOrder = (cRes.body as { data: { id: string; orderNumber: string } }).data;

    const getRes = mockRes();
    await getOrderById({ params: { id: createdOrder.orderNumber } } as unknown as AuthenticatedRequest, getRes);
    expect((getRes.body as { data: { id: string } }).data.id).toBe(createdOrder.id);

    const myRes = mockRes();
    await getMyOrders({ user } as unknown as AuthenticatedRequest, myRes);
    expect((myRes.body as { data: unknown[] }).data).toHaveLength(1);

    const rcpRes = mockRes();
    await getOrderReceipt({ params: { id: createdOrder.id } } as unknown as AuthenticatedRequest, rcpRes);
    expect((rcpRes.body as { data: { receiptId: string } }).data.receiptId).toBe(`RCP-${createdOrder.orderNumber}`);

    const canRes = mockRes();
    await cancelOrder({ user, params: { id: createdOrder.id } } as unknown as AuthenticatedRequest, canRes);
    expect((canRes.body as { data: { status: string } }).data.status).toBe('cancelled');
  });
});
