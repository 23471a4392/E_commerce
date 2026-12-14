import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Product, ProductVariant } from '../../../shared/types';
import {
  addItem as addCartEngineItem,
  createEmptyCart,
  recalculateCart,
  removeItem as removeCartEngineItem,
  updateQuantity as updateCartEngineQuantity,
  type CartItem,
  type CartState,
} from '../../../shared/utils/cartEngine';
import { orderService } from '../services';

export const CART_STORAGE_KEY = 'oppenheimer_cart_v1';

export type ShippingMethodType = CartState['shippingMethod'];

export interface CartContextValue {
  cart: CartState;
  items: CartItem[];
  itemCount: number;
  isDrawerOpen: boolean;
  isApplyingCoupon: boolean;
  couponError: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  updateItemQuantity: (productId: string, quantity: number, variant?: CartItem['variant']) => void;
  removeFromCart: (productId: string, variant?: CartItem['variant']) => void;
  setShippingMethod: (method: ShippingMethodType) => void;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadPersistedCart(): CartState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyCart();
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return createEmptyCart();
    const parsed = JSON.parse(raw) as Partial<CartState>;
    if (!Array.isArray(parsed.items)) return createEmptyCart();
    const base = {
      ...createEmptyCart(),
      ...parsed,
      items: parsed.items,
    };
    return recalculateCart(base, base.discountAmount || 0);
  } catch {
    return createEmptyCart();
  }
}

function toEngineVariant(variant?: ProductVariant): CartItem['variant'] {
  if (!variant?.attributes) return undefined;
  const size = variant.attributes.Size || variant.attributes.size;
  const color = variant.attributes.Color || variant.attributes.color;
  if (!size && !color) return undefined;
  return { size, color };
}

export function CartProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [cart, setCart] = useState<CartState>(() => loadPersistedCart());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  const addToCart = useCallback(
    (product: Product, quantity = 1, variant?: ProductVariant) => {
      const unitPrice = variant?.price ?? product.basePrice;
      const maxQuantity = Math.max(1, variant?.stock ?? product.stockQuantity ?? 1);
      const engineItem: CartItem = {
        productId: product.id,
        slug: product.slug,
        title: product.title,
        imageUrl: variant?.imageUrl || product.thumbnail || product.images[0] || '',
        unitPrice,
        quantity: Math.max(1, quantity),
        variant: toEngineVariant(variant),
        maxQuantity,
      };
      setCart((prev) => addCartEngineItem(prev, engineItem));
      setIsDrawerOpen(true);
    },
    []
  );

  const updateItemQuantity = useCallback(
    (productId: string, quantity: number, variant?: CartItem['variant']) => {
      setCart((prev) => updateCartEngineQuantity(prev, productId, quantity, variant));
    },
    []
  );

  const removeFromCart = useCallback(
    (productId: string, variant?: CartItem['variant']) => {
      setCart((prev) => removeCartEngineItem(prev, productId, variant));
    },
    []
  );

  const setShippingMethod = useCallback((method: ShippingMethodType) => {
    setCart((prev) => recalculateCart({ ...prev, shippingMethod: method }, prev.discountAmount));
  }, []);

  const applyCoupon = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        setCouponError('Enter a promo code to apply.');
        return false;
      }

      setIsApplyingCoupon(true);
      setCouponError(null);
      try {
        const res = await orderService.validateCoupon(code, cart.subtotal);
        if (!res.valid) {
          setCouponError(res.message || 'Promo code is not valid for this cart.');
          return false;
        }
        setCart((prev) =>
          recalculateCart({ ...prev, couponCode: res.code }, res.discountAmount)
        );
        return true;
      } catch (err) {
        setCouponError(err instanceof Error ? err.message : 'Unable to validate promo code.');
        return false;
      } finally {
        setIsApplyingCoupon(false);
      }
    },
    [cart.subtotal]
  );

  const removeCoupon = useCallback(() => {
    setCouponError(null);
    setCart((prev) => recalculateCart({ ...prev, couponCode: undefined }, 0));
  }, []);

  const clearCart = useCallback(() => {
    setCouponError(null);
    setCart(createEmptyCart());
  }, []);

  const itemCount = useMemo(
    () => cart.items.reduce((sum, item) => sum + item.quantity, 0),
    [cart.items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      items: cart.items,
      itemCount,
      isDrawerOpen,
      isApplyingCoupon,
      couponError,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addToCart,
      updateItemQuantity,
      removeFromCart,
      setShippingMethod,
      applyCoupon,
      removeCoupon,
      clearCart,
    }),
    [
      cart,
      itemCount,
      isDrawerOpen,
      isApplyingCoupon,
      couponError,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addToCart,
      updateItemQuantity,
      removeFromCart,
      setShippingMethod,
      applyCoupon,
      removeCoupon,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
