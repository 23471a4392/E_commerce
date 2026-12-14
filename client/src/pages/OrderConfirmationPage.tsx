import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, Package, Printer, Truck } from 'lucide-react';
import type { Order } from '../../../shared/types';
import { Badge, Button, EmptyState, Skeleton } from '../components/ui';
import { orderService } from '../services';

interface LocationState {
  order?: Order;
}

export function OrderConfirmationPage(): React.ReactElement {
  const { id = '' } = useParams<{ id: string }>();
  const location = useLocation();
  const initialOrder = (location.state as LocationState | null)?.order ?? null;

  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (initialOrder || !id) return;
    let active = true;
    setLoading(true);
    orderService
      .getOrderById(id)
      .then((res) => {
        if (active) setOrder(res);
      })
      .catch((err) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Unable to load order.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, initialOrder]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (loadError || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title="Order Receipt Not Found"
          description={loadError || 'We could not locate the confirmation for this order.'}
          action={
            <Link
              to="/catalog"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Continue Shopping
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Order Confirmed
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-gray-900">
              Thank you, {order.customerName}!
            </h1>
            <p className="mt-1 text-sm text-gray-700">
              Confirmation #{order.orderNumber} sent to <strong>{order.customerEmail}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Receipt
          </Button>
          <Link
            to={`/orders/${encodeURIComponent(order.id)}/track`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
          >
            <Truck className="h-4 w-4" aria-hidden="true" />
            Track Package
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Shipping Destination
          </div>
          <p className="text-sm text-gray-700">{order.shippingAddress.fullName}</p>
          <p className="text-sm text-gray-600">
            {order.shippingAddress.street}
            {order.shippingAddress.apartment ? `, ${order.shippingAddress.apartment}` : ''}
          </p>
          <p className="text-sm text-gray-600">
            {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
            {order.shippingAddress.postalCode} ({order.shippingAddress.country})
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Package className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Fulfillment &amp; Payment
            </span>
            <Badge variant="brand">{order.status}</Badge>
          </div>
          <p className="text-sm text-gray-600">
            Shipping Tier: <strong className="text-gray-900">{order.shippingMethod}</strong>
          </p>
          <p className="text-sm text-gray-600">
            Payment Method:{' '}
            <strong className="text-gray-900">{order.paymentDetails.method}</strong> (
            {order.paymentDetails.status})
          </p>
          {order.estimatedDeliveryDate && (
            <p className="text-sm text-gray-600">
              Estimated Arrival:{' '}
              <strong className="text-gray-900">
                {new Date(order.estimatedDeliveryDate).toLocaleDateString()}
              </strong>
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-bold text-gray-900">Items Ordered</h2>
        <ul className="divide-y divide-gray-100">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
              <div>
                <p className="font-semibold text-gray-900">{item.productTitle}</p>
                <p className="text-xs text-gray-500">
                  Qty {item.quantity} × ${item.unitPrice.toFixed(2)}
                </p>
              </div>
              <span className="font-bold text-gray-900">${item.totalPrice.toFixed(2)}</span>
            </li>
          ))}
        </ul>

        <div className="border-t border-gray-200 pt-4 space-y-1.5 text-sm">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span>${order.subtotal.toFixed(2)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Discount</span>
              <span>-${order.discountAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-gray-600">
            <span>Shipping</span>
            <span>{order.shippingFee === 0 ? 'FREE' : `$${order.shippingFee.toFixed(2)}`}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Tax</span>
            <span>${order.taxAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-gray-100 text-base font-extrabold text-gray-900">
            <span>Total Paid</span>
            <span>${order.totalAmount.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
