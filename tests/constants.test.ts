import { describe, it, expect } from 'vitest';
import {
  SHIPPING_METHODS,
  ORDER_STATUS_LABELS,
  isValidOrderTransition,
  resolveLoyaltyTier,
  TICKET_PRIORITY_SLA_HOURS,
} from '../shared/constants';

describe('Shared Domain Constants', () => {
  it('defines three shipping methods with valid pricing', () => {
    expect(SHIPPING_METHODS).toHaveLength(3);
    expect(SHIPPING_METHODS.map((m) => m.id)).toEqual(['standard', 'express', 'overnight']);
    for (const method of SHIPPING_METHODS) {
      expect(method.price).toBeGreaterThan(0);
    }
  });

  it('validates order status transition state machine', () => {
    expect(ORDER_STATUS_LABELS.delivered).toBe('Delivered');
    expect(isValidOrderTransition('pending', 'processing')).toBe(true);
    expect(isValidOrderTransition('processing', 'shipped')).toBe(true);
    expect(isValidOrderTransition('delivered', 'pending')).toBe(false);
    expect(isValidOrderTransition('refunded', 'shipped')).toBe(false);
    expect(isValidOrderTransition('shipped', 'shipped')).toBe(true);
  });

  it('resolves loyalty tiers accurately from lifetime points', () => {
    expect(resolveLoyaltyTier(0).tier).toBe('bronze');
    expect(resolveLoyaltyTier(999).tier).toBe('bronze');
    expect(resolveLoyaltyTier(1000).tier).toBe('silver');
    expect(resolveLoyaltyTier(6500).tier).toBe('gold');
    expect(resolveLoyaltyTier(20000).tier).toBe('platinum');
  });

  it('defines decreasing SLA hours for higher ticket priority', () => {
    expect(TICKET_PRIORITY_SLA_HOURS.urgent).toBeLessThan(TICKET_PRIORITY_SLA_HOURS.high);
    expect(TICKET_PRIORITY_SLA_HOURS.high).toBeLessThan(TICKET_PRIORITY_SLA_HOURS.medium);
    expect(TICKET_PRIORITY_SLA_HOURS.medium).toBeLessThan(TICKET_PRIORITY_SLA_HOURS.low);
  });
});
