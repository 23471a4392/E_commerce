import React, { useCallback, useEffect, useState } from 'react';
import { Download, Truck } from 'lucide-react';
import { ORDER_STATUS_TRANSITIONS } from '../../../../shared/constants';
import type { Order, OrderStatus } from '../../../../shared/types';
import { useToast } from '../../context';
import { enterpriseService } from '../../services';
import { Badge, Button, Skeleton } from '../ui';

const FILTER_STATUSES: (OrderStatus | 'all')[] = [
  'all',
  'pending',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export function OrderFulfillmentManager(): React.ReactElement {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { success, error } = useToast();

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await enterpriseService.listAdminOrders(
        statusFilter === 'all' ? undefined : statusFilter
      );
      setOrders(data);
    } catch (err) {
      error('Failed to load orders', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, error]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleAdvanceStatus = async (order: Order, nextStatus: OrderStatus) => {
    setUpdatingId(order.id);
    try {
      const tracking = trackingDrafts[order.id]?.trim() || order.trackingNumber;
      const updated = await enterpriseService.updateOrderStatus(order.id, nextStatus, tracking);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      success('Order updated', `${updated.orderNumber} -> ${updated.status}`);
    } catch (err) {
      error('Transition failed', err instanceof Error ? err.message : 'Invalid status transition.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportOrdersCsv = async () => {
    try {
      const csv = await enterpriseService.exportOrdersCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'oppenheimer-orders.csv';
      link.click();
      URL.revokeObjectURL(url);
      success('Exported orders CSV');
    } catch (err) {
      error('Export failed', err instanceof Error ? err.message : 'Try again.');
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Order &amp; Fulfillment Queue</h2>
          <p className="text-xs text-gray-500">
            Transition order milestones, assign carrier tracking numbers, and export logs.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleExportOrdersCsv}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Orders CSV
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Order status filter">
        {FILTER_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            role="tab"
            aria-selected={statusFilter === st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-colors ${
              statusFilter === st
                ? 'bg-brand-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {st.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full rounded-xl" />
      ) : orders.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">
          No orders match the selected status filter.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
              <tr>
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 px-3">Customer</th>
                <th className="py-2 px-3">Total</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Tracking</th>
                <th className="py-2 pl-3 text-right">Next Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => {
                const allowedNext = ORDER_STATUS_TRANSITIONS[order.status] || [];
                return (
                  <tr key={order.id}>
                    <td className="py-3 pr-3 font-semibold text-gray-900 whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-gray-900">{order.customerName}</p>
                      <p className="text-xs text-gray-500">{order.customerEmail}</p>
                    </td>
                    <td className="py-3 px-3 font-bold">${order.totalAmount.toFixed(2)}</td>
                    <td className="py-3 px-3">
                      <Badge variant={order.status === 'delivered' ? 'success' : 'brand'}>
                        {order.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3">
                      <input
                        type="text"
                        value={trackingDrafts[order.id] ?? order.trackingNumber ?? ''}
                        onChange={(e) =>
                          setTrackingDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        placeholder="1Z999..."
                        aria-label={`Tracking number for ${order.orderNumber}`}
                        className="w-32 rounded-lg border border-gray-300 px-2 py-1 text-xs font-mono"
                      />
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      {allowedNext.length === 0 ? (
                        <span className="text-xs text-gray-400">Terminal</span>
                      ) : (
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {allowedNext.slice(0, 2).map((next) => (
                            <Button
                              key={next}
                              size="sm"
                              variant={next === 'cancelled' ? 'outline' : 'primary'}
                              isLoading={updatingId === order.id}
                              onClick={() => handleAdvanceStatus(order, next as OrderStatus)}
                            >
                              <Truck className="h-3 w-3" aria-hidden="true" />
                              {next.replace(/_/g, ' ')}
                            </Button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
