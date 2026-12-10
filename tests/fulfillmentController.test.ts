import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';
import {
  quoteShippingRates,
  allocateOrderShipment,
  advanceOrderShipment,
  getOrderPackSlip,
  listShipments,
} from '../server/src/controllers/fulfillmentController';
import { EnterpriseFulfillmentService } from '../server/src/services/fulfillmentService';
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

describe('FulfillmentController', () => {
  beforeEach(() => {
    db.reset();
    EnterpriseFulfillmentService.reset();
    db.createOrder({
      id: 'ord-1', orderNumber: 'OPP-200', userId: 'u-1', customerName: 'Alex', customerEmail: 'a@b.com',
      items: [{ id: 'oi-1', productId: 'p-1', productTitle: 'Laptop', productImage: '', unitPrice: 1200, quantity: 1, totalPrice: 1200 }],
      shippingAddress: { fullName: 'Alex', email: 'a@b.com', phone: '555', street: '1', city: 'SF', state: 'CA', postalCode: '94107', country: 'US' },
      shippingMethod: 'standard',
      paymentDetails: { method: 'paypal', transactionId: 'tx_1', status: 'paid' },
      subtotal: 1200, discountAmount: 0, shippingFee: 0, taxAmount: 96, totalAmount: 1296,
      status: 'processing', createdAt: '', updatedAt: '',
    });
  });

  it('quotes rates, allocates warehouse, retrieves pack slip, and advances status', async () => {
    const rateRes = mockRes();
    await quoteShippingRates({ body: { totalWeightOz: 24, service: 'standard' } } as Request, rateRes);
    expect((rateRes.body as { data: unknown[] }).data.length).toBeGreaterThan(0);

    const allocRes = mockRes();
    await allocateOrderShipment({ params: { id: 'ord-1' }, body: { service: 'standard', carrier: 'UPS' } } as unknown as Request, allocRes);
    expect(allocRes.statusCode).toBe(201);

    const slipRes = mockRes();
    await getOrderPackSlip({ params: { id: 'ord-1' } } as unknown as Request, slipRes);
    expect((slipRes.body as { data: { packSlip: string } }).data.packSlip).toContain('OPP-200');

    const advRes = mockRes();
    await advanceOrderShipment({ params: { id: 'ord-1' }, body: { status: 'allocated' } } as unknown as Request, advRes);
    expect((advRes.body as { data: { status: string } }).data.status).toBe('allocated');

    const listRes = mockRes();
    await listShipments({} as Request, listRes);
    expect((listRes.body as { data: unknown[] }).data).toHaveLength(1);
  });
});
