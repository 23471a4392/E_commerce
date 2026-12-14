import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, PackageCheck, Search, Truck, XCircle } from 'lucide-react';
import type { Order, OrderStatus } from '../../../shared/types';
import { Badge, Button, EmptyState, Skeleton } from '../components/ui';
import { useAuth, useToast } from '../context';
import { orderService } from '../services';

const TIMELINE_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'pending', label: 'Order Placed' },
  { status: 'processing', label: 'Packing at Hub' },
  { status: 'shipped', label: 'In Transit' },
  { status: 'out_for_delivery', label: 'Out for Delivery' },
  { status: 'delivered', label: 'Delivered' },
];

export function OrderTrackingPage(): React.ReactElement {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { success, error } = useToast();

  const [lookupId, setLookupId] = useState(id);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async (orderId: string) => {
    if (!orderId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await orderService.getOrderById(orderId);
      setOrder(res);
    } catch (err) {
      setOrder(null);
      setLoadError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (id) {
      setLookupId(id);
      loadOrder(id);
    }
  }, [id, loadOrder]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lookupId.trim();
    if (!trimmed) return;
    navigate(`/orders/${encodeURIComponent(trimmed)}/track`);
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const updated = await orderService.cancelOrder(order.id, 'Customer requested cancellation');
      setOrder(updated);
      success('Order cancelled', `Order ${updated.orderNumber} has been cancelled.`);
    } catch (err) {
      error('Cancellation failed', err instanceof Error ? err.message : 'Cannot cancel order.');
    } finally {
      setCancelling(false);
    }
  };

  const currentStepIndex = order
    ? TIMELINE_STEPS.findIndex((s) => s.status === order.status)
    : -1;
  const isCancelled = order?.status === 'cancelled' || order?.status === 'refunded';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">Track Your Order</h1>
          <p className="mt-1 text-sm text-gray-600">
            Real-time warehouse dispatch milestones and carrier tracking updates.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2">
          <label htmlFor="track-order-id" className="sr-only">
            Order ID
          </label>
          <input
            id="track-order-id"
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Enter Order ID..."
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          />
          <Button type="submit" size="sm">
            <Search className="h-4 w-4" aria-hidden="true" />
            Lookup
          </Button>
        </form>
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full rounded-2xl" />
      ) : loadError || !order ? (
        <EmptyState
          icon={<Truck className="h-6 w-6" aria-hidden="true" />}
          title={id ? 'Order Not Found' : 'Enter an Order ID'}
          description={loadError || 'Provide an order identifier above to inspect shipment milestones.'}
          action={
            <Link
              to="/account"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
            >
              View Order History
            </Link>
          }
        />
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Order #{order.orderNumber}
              </p>
              <p className="mt-1 text-sm text-gray-700">
                Placed on {new Date(order.createdAt).toLocaleDateString()} · Total{' '}
                <strong>${order.totalAmount.toFixed(2)}</strong>
              </p>
              {order.trackingNumber && (
                <p className="mt-1 text-xs font-mono text-brand-700">
                  {order.carrier || 'Carrier'} Tracking: {order.trackingNumber}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <Badge variant={isCancelled ? 'danger' : 'brand'}>{order.status}</Badge>
              {isAuthenticated &&
                (order.status === 'pending' || order.status === 'processing') && (
                  <Button
                    variant="danger"
                    size="sm"
                    isLoading={cancelling}
                    onClick={handleCancelOrder}
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Cancel Order
                  </Button>
                )}
            </div>
          </div>

          {isCancelled ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              This order has been marked as <strong>{order.status}</strong>. Inventory reservations have been released.
            </div>
          ) : (
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-5">
              {TIMELINE_STEPS.map((step, idx) => {
                const completed = currentStepIndex >= idx;
                return (
                  <li
                    key={step.status}
                    className={`rounded-xl border p-3.5 text-center ${
                      completed
                        ? 'border-brand-200 bg-brand-50 text-brand-950'
                        : 'border-gray-200 bg-gray-50 text-gray-400'
                    }`}
                  >
                    {completed ? (
                      <CheckCircle2
                        className="mx-auto h-5 w-5 text-brand-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <PackageCheck className="mx-auto h-5 w-5 text-gray-300" aria-hidden="true" />
                    )}
                    <p className="mt-2 text-xs font-semibold">{step.label}</p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
