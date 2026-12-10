import { describe, it, expect, beforeEach } from 'vitest';
import { PaymentService } from '../server/src/services/paymentService';
import { db } from '../server/src/db/database';
import { ValidationError } from '../shared/errors/AppError';

describe('PaymentService', () => {
  beforeEach(() => {
    db.reset();
    PaymentService.reset();
    db.createOrder({
      id: 'ord-1',
      orderNumber: 'OPP-1001',
      userId: 'usr-1',
      customerName: 'Alex',
      customerEmail: 'alex@example.com',
      items: [],
      shippingAddress: {
        fullName: 'Alex', email: 'alex@example.com', phone: '555',
        street: '1', city: 'SF', state: 'CA', postalCode: '94107', country: 'US',
      },
      shippingMethod: 'standard',
      paymentDetails: { method: 'stripe_mock', transactionId: 'txn_123', status: 'paid' },
      subtotal: 100,
      discountAmount: 0,
      shippingFee: 0,
      taxAmount: 8,
      totalAmount: 108,
      status: 'delivered',
      createdAt: '2026-08-01T00:00:00Z',
      updatedAt: '2026-08-01T00:00:00Z',
    });
  });

  it('creates and confirms payment intents with Luhn validation', () => {
    const intent = PaymentService.createIntent({ amount: 108, currency: 'USD', provider: 'stripe' });
    expect(intent.status).toBe('requires_confirmation');

    expect(() => PaymentService.confirmIntent(intent.id, '4111111111111112')).toThrow(ValidationError);

    const confirmed = PaymentService.confirmIntent(intent.id, '4242424242424242');
    expect(confirmed.status).toBe('succeeded');
  });

  it('handles customer refund requests and admin processing', () => {
    const req = PaymentService.requestRefund({
      orderId: 'ord-1',
      userId: 'usr-1',
      reason: 'defective_product',
      notes: 'Speaker crackles',
    });
    expect(req.status).toBe('pending');
    expect(req.amount).toBe(108);

    const processed = PaymentService.processRefund(req.id, 'approved', 'usr-admin-1');
    expect(processed.status).toBe('processed');
    expect(db.getOrderById('ord-1')?.status).toBe('refunded');
    expect(db.getOrderById('ord-1')?.paymentDetails.status).toBe('refunded');
  });
});
