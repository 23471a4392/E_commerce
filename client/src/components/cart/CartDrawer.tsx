import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useCart, useToast } from '../../context';
import { Badge, Button, Drawer, EmptyState } from '../ui';

function formatMoney(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function CartDrawer(): React.ReactElement {
  const {
    cart,
    items,
    itemCount,
    isDrawerOpen,
    isApplyingCoupon,
    couponError,
    closeDrawer,
    updateItemQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { success } = useToast();
  const [promoCode, setPromoCode] = useState('');

  const netSubtotal = Math.max(0, cart.subtotal - cart.discountAmount);
  const freeShippingRemaining = Math.max(0, cart.freeShippingThreshold - netSubtotal);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await applyCoupon(promoCode);
    if (ok) {
      success('Promo applied', `Coupon ${promoCode.trim().toUpperCase()} added to cart.`);
      setPromoCode('');
    }
  };

  const footer =
    items.length > 0 ? (
      <div className="space-y-4">
        <form onSubmit={handleApplyPromo} className="space-y-1.5">
          <div className="flex gap-2">
            <label htmlFor="cart-drawer-promo" className="sr-only">
              Promo code
            </label>
            <input
              id="cart-drawer-promo"
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="Promo code (e.g. WELCOME10)"
              className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm uppercase placeholder:normal-case focus:border-brand-500"
            />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              isLoading={isApplyingCoupon}
            >
              Apply
            </Button>
          </div>
          {couponError && (
            <p role="alert" className="text-xs text-rose-600">
              {couponError}
            </p>
          )}
          {cart.couponCode && (
            <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
              <span className="inline-flex items-center gap-1 font-medium">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                {cart.couponCode} (-{formatMoney(cart.discountAmount)})
              </span>
              <button
                type="button"
                onClick={removeCoupon}
                className="font-semibold text-emerald-700 hover:underline"
              >
                Remove
              </button>
            </div>
          )}
        </form>

        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span>{formatMoney(cart.subtotal)}</span>
          </div>
          {cart.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <span>Discount</span>
              <span>-{formatMoney(cart.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-gray-600">
            <span>Estimated Shipping</span>
            <span>{cart.shippingCost === 0 ? 'FREE' : formatMoney(cart.shippingCost)}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Estimated Tax</span>
            <span>{formatMoney(cart.taxAmount)}</span>
          </div>
          <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-gray-900">
            <span>Estimated Total</span>
            <span>{formatMoney(cart.total)}</span>
          </div>
        </div>

        <Link
          to="/checkout"
          onClick={closeDrawer}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Proceed to Checkout
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    ) : undefined;

  return (
    <Drawer
      isOpen={isDrawerOpen}
      onClose={closeDrawer}
      title={`Your Cart (${itemCount})`}
      footer={footer}
    >
      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
          title="Your cart is empty"
          description="Explore electronics, workspace essentials, and curated artisan goods to fill your bag."
          action={
            <Link
              to="/catalog"
              onClick={closeDrawer}
              className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Browse Catalog
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-brand-100 bg-brand-50/70 p-3">
            <p className="text-xs font-medium text-brand-900">
              {freeShippingRemaining === 0
                ? 'You unlocked FREE standard shipping!'
                : `Add ${formatMoney(freeShippingRemaining)} more for FREE standard shipping`}
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-brand-100">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-300"
                style={{ width: `${Math.min(100, cart.freeShippingProgress)}%` }}
              />
            </div>
          </div>

          <ul className="divide-y divide-gray-200">
            {items.map((item) => {
              const variantKey = `${item.productId}-${item.variant?.size || ''}-${item.variant?.color || ''}`;
              return (
                <li key={variantKey} className="flex gap-3 py-4">
                  <img
                    src={
                      item.imageUrl ||
                      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=240&q=80'
                    }
                    alt={item.title}
                    className="h-20 w-20 shrink-0 rounded-lg border border-gray-200 object-cover bg-gray-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeDrawer}
                        className="text-sm font-semibold text-gray-900 hover:text-brand-600 line-clamp-2"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variant)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-rose-600"
                        aria-label={`Remove ${item.title}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {item.variant && (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {item.variant.color && <Badge variant="neutral">{item.variant.color}</Badge>}
                        {item.variant.size && <Badge variant="neutral">{item.variant.size}</Badge>}
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-gray-300 bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateItemQuantity(item.productId, item.quantity - 1, item.variant)
                          }
                          className="p-1.5 text-gray-600 hover:bg-gray-50"
                          aria-label={`Decrease quantity for ${item.title}`}
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold text-gray-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateItemQuantity(item.productId, item.quantity + 1, item.variant)
                          }
                          disabled={item.quantity >= item.maxQuantity}
                          className="p-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                          aria-label={`Increase quantity for ${item.title}`}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-gray-900">
                        {formatMoney(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Drawer>
  );
}
