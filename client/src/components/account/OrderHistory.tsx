import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Package, RotateCcw } from 'lucide-react';
import type { Order, OrderStatus } from '../../../../shared/types';
import { useToast } from '../../context';
import { enterpriseService, orderService } from '../../services';
import { Badge, Button, EmptyState, Modal, Skeleton } from '../ui';

const STATUS_BADGE: Record<OrderStatus, 'neutral' | 'brand' | 'success' | 'warning' | 'danger'> = {
  pending: 'warning',
  processing: 'brand',
  shipped: 'brand',
  out_for_delivery: 'brand',
  delivered: 'success',
  cancelled: 'danger',
  refunded: 'neutral',
};

export function OrderHistory(): React.ReactElement {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refundOrder, setRefundOrder] = useState<Order | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);
  const { success, error } = useToast();

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderService.getMyOrders();
      setOrders(data);
    } catch (err) {
      error('Unable to load orders', err instanceof Error ? err.message : 'Try again shortly.');
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleSubmitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundOrder || refundReason.trim().length < 5) {
      error('Reason required', 'Describe your return/refund reason (5+ chars).');
      return;
    }

    setSubmittingRefund(true);
    try {
      await enterpriseService.requestRefund(refundOrder.id, refundReason.trim(), refundOrder.totalAmount);
      success('Refund request submitted', `Support will review order ${refundOrder.orderNumber}.`);
      setRefundOrder(null);
      setRefundReason('');
      loadOrders();
    } catch (err) {
      error('Refund request failed', err instanceof Error ? err.message : 'Try again later.');
    } finally {
      setSubmittingRefund(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<Package className="h-6 w-6" aria-hidden="true" />}
        title="No orders placed yet"
        description="Once you place an order, receipts and live tracking milestones will appear here."
        action={
          <Link
            to="/catalog"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Start Shopping
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <article
          key={order.id}
          className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
            <div>
              <p className="text-sm font-bold text-gray-900">Order #{order.orderNumber}</p>
              <p className="text-xs text-gray-500">
                {new Date(order.createdAt).toLocaleDateString()} · {order.items.length} line item(s)
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={STATUS_BADGE[order.status]}>{order.status}</Badge>
              <span className="text-sm font-extrabold text-gray-900">
                ${order.totalAmount.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-gray-600">
              Delivering to: <strong>{order.shippingAddress.city}</strong>,{' '}
              {order.shippingAddress.state}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/order-confirmation/${encodeURIComponent(order.id)}`}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50"
              >
                Receipt
              </Link>
              <Link
                to={`/orders/${encodeURIComponent(order.id)}/track`}
                className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 font-semibold text-brand-700 hover:bg-brand-100"
              >
                Track <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
              {order.status === 'delivered' && (
                <button
                  type="button"
                  onClick={() => setRefundOrder(order)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-medium text-amber-800 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Request Refund
                </button>
              )}
            </div>
          </div>
        </article>
      ))}

      <Modal
        isOpen={Boolean(refundOrder)}
        onClose={() => setRefundOrder(null)}
        title={`Request Refund · ${refundOrder?.orderNumber || ''}`}
      >
        <form onSubmit={handleSubmitRefund} className="space-y-4">
          <p className="text-sm text-gray-600">
            Eligible orders receive full original-method refunds upon approval.
          </p>
          <div>
            <label htmlFor="refund-reason" className="block text-xs font-semibold text-gray-700 mb-1">
              Reason for Return / Refund
            </label>
            <textarea
              id="refund-reason"
              rows={3}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Damaged packaging, wrong size, or no longer needed..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRefundOrder(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submittingRefund}>
              Submit Refund Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
