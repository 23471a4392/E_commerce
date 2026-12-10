import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Response } from 'express';
import {
  createPaymentIntent,
  confirmPaymentIntent,
  getPaymentIntent,
  requestRefund,
  listRefunds,
  processRefund,
} from '../server/src/controllers/paymentController';
import { PaymentService } from '../server/src/services/paymentService';
import { AuthenticatedRequest } from '../server/src/middleware/auth';
import { db } from '../server/src/db/database';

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

describe('PaymentController', () => {
  beforeEach(() => {
    db.reset();
    PaymentService.reset();
    db.createOrder({
      id: 'ord-1', orderNumber: 'OPP-1', userId: 'u-1', customerName: 'Alex', customerEmail: 'a@b.com',
      items: [],
      shippingAddress: { fullName: 'Alex', email: 'a@b.com', phone: '555', street: '1', city: 'SF', state: 'CA', postalCode: '94107', country: 'US' },
      shippingMethod: 'standard',
      paymentDetails: { method: 'stripe_mock', transactionId: 'tx_1', status: 'paid' },
      subtotal: 50, discountAmount: 0, shippingFee: 10, taxAmount: 4, totalAmount: 64,
      status: 'delivered', createdAt: '', updatedAt: '',
    });
  });

  it('handles intent creation/confirmation and refund requests end-to-end', async () => {
    const createRes = mockRes();
    await createPaymentIntent({ body: { amount: 64, provider: 'stripe' } } as AuthenticatedRequest, createRes);
    expect(createRes.statusCode).toBe(201);
    const piId = (createRes.body as { data: { id: string } }).data.id;

    const confRes = mockRes();
    await confirmPaymentIntent(
      { params: { id: piId }, body: { cardNumber: '4242424242424242' } } as unknown as AuthenticatedRequest,
      confRes
    );
    expect((confRes.body as { data: { status: string } }).data.status).toBe('succeeded');

    const getRes = mockRes();
    await getPaymentIntent({ params: { id: piId } } as unknown as AuthenticatedRequest, getRes);
    expect((getRes.body as { data: { id: string } }).data.id).toBe(piId);

    const customer = { id: 'u-1', email: 'a@b.com', name: 'Alex', role: 'customer' as const, addresses: [], wishlistProductIds: [], createdAt: '' };
    const admin = { id: 'adm-1', email: 'adm@b.com', name: 'Adm', role: 'admin' as const, addresses: [], wishlistProductIds: [], createdAt: '' };

    const refRes = mockRes();
    await requestRefund({ user: customer, body: { orderId: 'ord-1', reason: 'customer_return' } } as unknown as AuthenticatedRequest, refRes);
    expect(refRes.statusCode).toBe(201);
    const refId = (refRes.body as { data: { id: string } }).data.id;

    const listRes = mockRes();
    await listRefunds({ user: customer } as unknown as AuthenticatedRequest, listRes);
    expect((listRes.body as { data: unknown[] }).data).toHaveLength(1);

    const procRes = mockRes();
    await processRefund({ user: admin, params: { id: refId }, body: { decision: 'approved' } } as unknown as AuthenticatedRequest, procRes);
    expect((procRes.body as { data: { status: string } }).data.status).toBe('processed');
  });
});
