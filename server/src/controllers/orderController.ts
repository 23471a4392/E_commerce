import { Response } from 'express';
import { OrderService } from '../services/orderService';
import { AuthenticatedRequest } from '../middleware/auth';
import { UnauthorizedError } from '../../../shared/errors/AppError';
import { FormattingUtils } from '../../../shared/utils/formatting';
import { ORDER_STATUS_LABELS } from '../../../shared/constants';

export async function createOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const order = OrderService.processCheckout(req.body || {}, req.user?.id);
  res.status(201).json({ success: true, data: order });
}

export async function getOrderById(req: AuthenticatedRequest, res: Response): Promise<void> {
  const order = OrderService.getOrderByIdOrNumber(String(req.params.id));
  res.json({ success: true, data: order });
}

export async function getMyOrders(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Not authenticated');
  }
  const orders = OrderService.getOrdersByUser(req.user.id);
  res.json({ success: true, data: orders });
}

export async function cancelOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError('Not authenticated');
  }
  const isAdmin = req.user.role === 'admin';
  const cancelled = OrderService.cancelOrder(String(req.params.id), req.user.id, isAdmin);
  res.json({ success: true, data: cancelled });
}

export async function getOrderReceipt(req: AuthenticatedRequest, res: Response): Promise<void> {
  const order = OrderService.getOrderByIdOrNumber(String(req.params.id));
  res.json({
    success: true,
    data: {
      receiptId: `RCP-${order.orderNumber}`,
      orderNumber: order.orderNumber,
      issuedAt: order.createdAt,
      statusLabel: ORDER_STATUS_LABELS[order.status],
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      shippingDestination: FormattingUtils.formatAddressSingleLine(order.shippingAddress),
      items: order.items.map((item) => ({
        title: item.productTitle,
        variant: item.variantName || 'Standard',
        quantity: item.quantity,
        unitPriceFormatted: FormattingUtils.formatCurrency(item.unitPrice),
        totalFormatted: FormattingUtils.formatCurrency(item.totalPrice),
      })),
      totals: {
        subtotal: FormattingUtils.formatCurrency(order.subtotal),
        discount: FormattingUtils.formatCurrency(order.discountAmount),
        shipping: FormattingUtils.formatCurrency(order.shippingFee),
        tax: FormattingUtils.formatCurrency(order.taxAmount),
        grandTotal: FormattingUtils.formatCurrency(order.totalAmount),
      },
      paymentTransactionId: order.paymentDetails.transactionId,
    },
  });
}
