import type { Order, ShippingAddress } from '../../../shared/types';
import { apiClient } from './apiClient';

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  discountAmount: number;
  message: string;
}

export interface CartQuotePayload {
  items: { productId: string; quantity: number; variantId?: string }[];
  couponCode?: string;
  shippingMethod?: 'standard' | 'express' | 'overnight';
  stateCode?: string;
}

export interface CartQuoteResponse {
  subtotal: number;
  discount: number;
  shippingCost: number;
  tax: number;
  total: number;
  appliedCoupon?: CouponValidationResult | null;
}

export interface CreateOrderPayload {
  items: { productId: string; variantId?: string; quantity: number }[];
  shippingAddress: ShippingAddress;
  billingAddress?: ShippingAddress;
  paymentMethod: string;
  shippingMethod?: 'standard' | 'express' | 'overnight';
  couponCode?: string;
  notes?: string;
  guestEmail?: string;
}

export const orderService = {
  validateCoupon(code: string, subtotal: number): Promise<CouponValidationResult> {
    return apiClient.post<CouponValidationResult>('/cart/validate-coupon', { code, subtotal });
  },

  getCartQuote(payload: CartQuotePayload): Promise<CartQuoteResponse> {
    return apiClient.post<CartQuoteResponse>('/cart/quote', payload);
  },

  createOrder(payload: CreateOrderPayload): Promise<Order> {
    return apiClient.post<Order>('/orders', payload);
  },

  getMyOrders(): Promise<Order[]> {
    return apiClient.get<Order[]>('/orders/my-orders');
  },

  getOrderById(id: string): Promise<Order> {
    return apiClient.get<Order>(`/orders/${encodeURIComponent(id)}`);
  },

  getOrderReceipt(id: string): Promise<Record<string, unknown>> {
    return apiClient.get<Record<string, unknown>>(`/orders/${encodeURIComponent(id)}/receipt`);
  },

  cancelOrder(id: string, reason?: string): Promise<Order> {
    return apiClient.post<Order>(`/orders/${encodeURIComponent(id)}/cancel`, { reason });
  },
};
