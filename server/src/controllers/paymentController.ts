import { Response } from 'express';
import { PaymentService } from '../services/paymentService';
import { AuthenticatedRequest } from '../middleware/auth';
import { UnauthorizedError, ValidationError } from '../../../shared/errors/AppError';

export async function createPaymentIntent(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { amount, currency, provider, orderId, metadata } = req.body || {};
  const intent = PaymentService.createIntent({ amount: Number(amount), currency, provider, orderId, metadata });
  res.status(201).json({ success: true, data: intent });
}

export async function confirmPaymentIntent(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { cardNumber } = req.body || {};
  const intent = PaymentService.confirmIntent(String(req.params.id), cardNumber);
  res.json({ success: true, data: intent });
}

export async function getPaymentIntent(req: AuthenticatedRequest, res: Response): Promise<void> {
  const intent = PaymentService.getIntent(String(req.params.id));
  res.json({ success: true, data: intent });
}

export async function requestRefund(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const { orderId, reason, notes } = req.body || {};
  if (!orderId) throw new ValidationError('orderId is required.');
  const refund = PaymentService.requestRefund({
    orderId,
    userId: req.user.id,
    reason,
    notes,
  });
  res.status(201).json({ success: true, data: refund });
}

export async function listRefunds(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const isAdmin = req.user.role === 'admin';
  const refunds = PaymentService.getRefunds(isAdmin ? undefined : req.user.id);
  res.json({ success: true, data: refunds });
}

export async function processRefund(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const { decision, notes } = req.body || {};
  if (decision !== 'approved' && decision !== 'rejected') {
    throw new ValidationError('decision must be "approved" or "rejected".');
  }
  const refund = PaymentService.processRefund(String(req.params.id), decision, req.user.id, notes);
  res.json({ success: true, data: refund });
}
