import { ShippingMethod } from '../types/cart';
import { OrderStatus } from '../types/order';
import { LoyaltyTier } from '../types/loyalty';
import { PaymentProvider } from '../types/payment';
import { TicketPriority } from '../types/support';

export const DEFAULT_CURRENCY = 'USD';

export const FREE_SHIPPING_THRESHOLD_USD = 100;

export const DEFAULT_PAGINATION = {
  page: 1,
  limit: 12,
  maxLimit: 100,
} as const;

export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'standard',
    name: 'Standard Ground Shipping',
    description: 'Reliable door-to-door ground delivery',
    price: 9.99,
    estimatedDays: '3-5 Business Days',
  },
  {
    id: 'express',
    name: 'Express Air Courier',
    description: 'Priority air dispatch with live tracking',
    price: 19.99,
    estimatedDays: '1-2 Business Days',
  },
  {
    id: 'overnight',
    name: 'Next-Day Overnight Priority',
    description: 'Guaranteed next business morning arrival',
    price: 34.99,
    estimatedDays: 'Next Business Day',
  },
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending Confirmation',
  processing: 'Processing & Packing',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered', 'cancelled'],
  out_for_delivery: ['delivered'],
  delivered: ['refunded'],
  cancelled: ['refunded'],
  refunded: [],
};

export function isValidOrderTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return ORDER_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface LoyaltyTierRule {
  tier: LoyaltyTier;
  minLifetimePoints: number;
  multiplier: number;
  discountPercent: number;
  badgeColor: string;
}

export const LOYALTY_TIER_RULES: LoyaltyTierRule[] = [
  { tier: 'bronze', minLifetimePoints: 0, multiplier: 1.0, discountPercent: 0, badgeColor: '#cd7f32' },
  { tier: 'silver', minLifetimePoints: 1000, multiplier: 1.25, discountPercent: 5, badgeColor: '#94a3b8' },
  { tier: 'gold', minLifetimePoints: 5000, multiplier: 1.5, discountPercent: 10, badgeColor: '#eab308' },
  { tier: 'platinum', minLifetimePoints: 15000, multiplier: 2.0, discountPercent: 15, badgeColor: '#6366f1' },
];

export function resolveLoyaltyTier(lifetimePoints: number): LoyaltyTierRule {
  const sorted = [...LOYALTY_TIER_RULES].sort((a, b) => b.minLifetimePoints - a.minLifetimePoints);
  return sorted.find((r) => lifetimePoints >= r.minLifetimePoints) ?? LOYALTY_TIER_RULES[0];
}

export const PAYMENT_PROVIDER_LABELS: Record<PaymentProvider, string> = {
  stripe: 'Credit / Debit Card (Stripe)',
  paypal: 'PayPal Express',
  apple_pay: 'Apple Pay',
  crypto_web3: 'Web3 USDC / ETH',
  klarna_bnpl: 'Klarna Pay in 4',
  cash_on_delivery: 'Cash on Delivery',
};

export const TICKET_PRIORITY_SLA_HOURS: Record<TicketPriority, number> = {
  low: 48,
  medium: 24,
  high: 8,
  urgent: 2,
};
