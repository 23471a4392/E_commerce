import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database';
import { PaymentIntent, PaymentProvider, RefundRequest } from '../../../shared/types/payment';
import { ValidationUtils } from '../../../shared/utils/validation';
import { ForbiddenError, NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class PaymentService {
  private static intents: Map<string, PaymentIntent> = new Map();
  private static refunds: Map<string, RefundRequest> = new Map();

  public static reset(): void {
    this.intents.clear();
    this.refunds.clear();
  }

  public static createIntent(params: {
    amount: number;
    currency?: string;
    provider: PaymentProvider;
    orderId?: string;
    metadata?: Record<string, string>;
  }): PaymentIntent {
    const amount = Number(params.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ValidationError('Payment amount must be greater than zero.');
    }

    const intent: PaymentIntent = {
      id: `pi_${uuidv4().slice(0, 12)}`,
      orderId: params.orderId,
      amount: parseFloat(amount.toFixed(2)),
      currency: (params.currency || 'USD').toUpperCase(),
      provider: params.provider || 'stripe',
      clientSecret: `cs_${uuidv4().replace(/-/g, '')}`,
      status: 'requires_confirmation',
      createdAt: new Date().toISOString(),
      metadata: params.metadata,
    };
    this.intents.set(intent.id, intent);
    return intent;
  }

  public static confirmIntent(intentId: string, cardNumber?: string): PaymentIntent {
    const intent = this.intents.get(intentId);
    if (!intent) throw new NotFoundError('PaymentIntent', intentId);
    if (intent.status === 'succeeded') return intent;
    if (intent.status === 'canceled') {
      throw new ValidationError('Cannot confirm a canceled payment intent.');
    }

    if (intent.provider === 'stripe' && cardNumber) {
      if (!ValidationUtils.isValidLuhnCreditCard(cardNumber)) {
        intent.status = 'failed';
        this.intents.set(intent.id, intent);
        throw new ValidationError('Card number failed Luhn verification.');
      }
    }

    intent.status = 'succeeded';
    this.intents.set(intent.id, intent);
    return intent;
  }

  public static getIntent(intentId: string): PaymentIntent {
    const intent = this.intents.get(intentId);
    if (!intent) throw new NotFoundError('PaymentIntent', intentId);
    return intent;
  }

  public static requestRefund(params: {
    orderId: string;
    userId: string;
    reason: RefundRequest['reason'];
    notes?: string;
  }): RefundRequest {
    const order = db.getOrderById(params.orderId);
    if (!order) throw new NotFoundError('Order', params.orderId);
    if (order.userId !== params.userId) {
      throw new ForbiddenError('You can only request refunds for your own orders.');
    }
    if (order.status === 'refunded') {
      throw new ValidationError('Order has already been refunded.');
    }

    const refund: RefundRequest = {
      id: `ref-${uuidv4().slice(0, 8)}`,
      orderId: order.id,
      transactionId: order.paymentDetails.transactionId,
      amount: order.totalAmount,
      reason: params.reason || 'customer_return',
      status: 'pending',
      requestedByUserId: params.userId,
      notes: params.notes,
      createdAt: new Date().toISOString(),
    };
    this.refunds.set(refund.id, refund);
    return refund;
  }

  public static processRefund(
    refundId: string,
    decision: 'approved' | 'rejected',
    adminUserId: string,
    notes?: string
  ): RefundRequest {
    const refund = this.refunds.get(refundId);
    if (!refund) throw new NotFoundError('RefundRequest', refundId);
    if (refund.status !== 'pending') {
      throw new ValidationError(`Refund request '${refundId}' has already been ${refund.status}.`);
    }

    refund.status = decision === 'approved' ? 'processed' : 'rejected';
    refund.processedByUserId = adminUserId;
    refund.processedAt = new Date().toISOString();
    if (notes) refund.notes = notes;
    this.refunds.set(refund.id, refund);

    if (decision === 'approved') {
      const order = db.getOrderById(refund.orderId);
      if (order) {
        order.paymentDetails.status = 'refunded';
        db.updateOrderStatus(order.id, 'refunded');
      }
    }

    return refund;
  }

  public static getRefunds(userId?: string): RefundRequest[] {
    const all = Array.from(this.refunds.values());
    return (userId ? all.filter((r) => r.requestedByUserId === userId) : all).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
}
