import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Lock, ShoppingBag } from 'lucide-react';
import type { ShippingAddress } from '../../../shared/types';
import { AddressStep, PaymentStep, type PaymentSelection } from '../components/checkout';
import { EmptyState } from '../components/ui';
import { useAuth, useCart, useToast } from '../context';
import { enterpriseService, orderService } from '../services';

export function CheckoutPage(): React.ReactElement {
  const { user } = useAuth();
  const { cart, items, setShippingMethod, clearCart } = useCart();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const defaultSavedAddress = useMemo<ShippingAddress>(() => {
    const idx = user?.defaultShippingAddressIndex ?? 0;
    const saved = user?.addresses?.[idx] || user?.addresses?.[0];
    if (saved) return saved;
    return {
      fullName: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      street: '',
      apartment: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'US',
    };
  }, [user]);

  const [step, setStep] = useState<'shipping' | 'payment'>('shipping');
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>(defaultSavedAddress);
  const [orderNotes, setOrderNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
          title="Your checkout bag is empty"
          description="Add products to your cart before starting checkout."
          action={
            <Link
              to="/catalog"
              className="inline-flex items-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Browse Storefront
            </Link>
          }
        />
      </div>
    );
  }

  const handlePaymentComplete = async (payment: PaymentSelection) => {
    setIsSubmitting(true);
    try {
      if (payment.method === 'credit_card' || payment.method === 'stripe_mock') {
        const intent = await enterpriseService.createPaymentIntent({
          amount: cart.total,
          currency: cart.currency,
          method: payment.method,
        });
        await enterpriseService.confirmPaymentIntent(intent.id, {
          cardNumber: payment.cardNumber,
        });
      }

      const createdOrder = await orderService.createOrder({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress,
        billingAddress: shippingAddress,
        paymentMethod: payment.method,
        shippingMethod: cart.shippingMethod,
        couponCode: cart.couponCode,
        notes: orderNotes.trim() || undefined,
        guestEmail: shippingAddress.email,
      });

      clearCart();
      success('Order confirmed', `Order ${createdOrder.orderNumber} has been placed.`);
      navigate(`/order-confirmation/${encodeURIComponent(createdOrder.id)}`, {
        state: { order: createdOrder },
      });
    } catch (err) {
      error(
        'Checkout failed',
        err instanceof Error ? err.message : 'Unable to complete order. Please verify your details.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">Checkout</h1>
          <p className="mt-1 text-sm text-gray-600 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Encrypted guest &amp; member checkout with stock reservation
          </p>
        </div>

        <ol className="flex items-center gap-3 text-sm font-semibold">
          <li className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                step === 'payment'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-brand-600 text-white'
              }`}
            >
              {step === 'payment' ? <Check className="h-4 w-4" aria-hidden="true" /> : '1'}
            </span>
            <span className={step === 'shipping' ? 'text-brand-700' : 'text-gray-600'}>
              Shipping
            </span>
          </li>
          <span className="text-gray-300">/</span>
          <li className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                step === 'payment'
                  ? 'bg-brand-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              2
            </span>
            <span className={step === 'payment' ? 'text-brand-700' : 'text-gray-500'}>
              Payment
            </span>
          </li>
        </ol>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          {step === 'shipping' ? (
            <div className="space-y-6">
              <AddressStep
                initialAddress={shippingAddress}
                savedAddresses={user?.addresses || []}
                shippingMethod={cart.shippingMethod}
                onShippingMethodChange={setShippingMethod}
                onNext={(addr) => {
                  setShippingAddress(addr);
                  setStep('payment');
                }}
              />
              <div>
                <label htmlFor="checkout-notes" className="block text-xs font-semibold text-gray-700 mb-1">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Gate code, concierge instructions, or preferred delivery window..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-gray-900">Ship to: </span>
                  <span className="text-gray-600">
                    {shippingAddress.fullName}, {shippingAddress.street}, {shippingAddress.city},{' '}
                    {shippingAddress.state} {shippingAddress.postalCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('shipping')}
                  className="font-semibold text-brand-600 hover:underline shrink-0 ml-3"
                >
                  Edit
                </button>
              </div>

              <PaymentStep
                totalAmount={cart.total}
                isSubmitting={isSubmitting}
                onBack={() => setStep('shipping')}
                onComplete={handlePaymentComplete}
              />
            </div>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-28 rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
            <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>
            <ul className="divide-y divide-gray-100 max-h-72 overflow-y-auto pr-1 scrollbar-thin">
              {items.map((item, idx) => (
                <li key={`${item.productId}-${idx}`} className="flex justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{item.title}</p>
                    <p className="text-xs text-gray-500">Qty {item.quantity}</p>
                  </div>
                  <span className="font-semibold text-gray-900 shrink-0">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-2 border-t border-gray-200 pt-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>${cart.subtotal.toFixed(2)}</span>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Promo ({cart.couponCode})</span>
                  <span>-${cart.discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Shipping ({cart.shippingMethod})</span>
                <span>{cart.shippingCost === 0 ? 'FREE' : `$${cart.shippingCost.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Estimated Tax</span>
                <span>${cart.taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-extrabold text-gray-900">
                <span>Total</span>
                <span>${cart.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
