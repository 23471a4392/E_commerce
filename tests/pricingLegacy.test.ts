import { describe, expect, it } from 'vitest';
import {
  PricingEngine,
  STATE_TAX_RATES,
  SUPPORTED_CURRENCIES,
} from '../shared/utils/pricing';

describe('PricingEngine (shared/utils/pricing)', () => {
  it('converts USD amounts to supported currencies accurately', () => {
    expect(SUPPORTED_CURRENCIES.USD.rateVsUSD).toBe(1);
    const eur = PricingEngine.convertCurrency(100, 'EUR');
    expect(eur.symbol).toBe(SUPPORTED_CURRENCIES.EUR.symbol);
    expect(eur.amount).toBeCloseTo(100 * SUPPORTED_CURRENCIES.EUR.rateVsUSD, 2);

    const usd = PricingEngine.convertCurrency(49.99, 'USD');
    expect(usd.amount).toBe(49.99);
    expect(usd.symbol).toBe('$');

    const jpy = PricingEngine.convertCurrency(10, 'JPY');
    expect(jpy.amount).toBe(Math.round(10 * SUPPORTED_CURRENCIES.JPY.rateVsUSD));

    const fallback = PricingEngine.convertCurrency(25, 'UNKNOWN');
    expect(fallback).toEqual({ amount: 25, symbol: '$' });
  });

  it('calculates state tax using configured rates and DEFAULT fallback rate', () => {
    const caRate = STATE_TAX_RATES.CA;
    expect(PricingEngine.calculateStateTax(100, 'ca')).toBeCloseTo(100 * caRate, 2);
    expect(PricingEngine.calculateStateTax(100, 'ZZ')).toBeCloseTo(100 * STATE_TAX_RATES.DEFAULT, 2);
    expect(PricingEngine.calculateStateTax(0, 'CA')).toBe(0);
  });

  it('applies volume discounts at quantity thresholds 10, 20, and 50', () => {
    expect(PricingEngine.calculateVolumeDiscount(100, 5)).toEqual({
      unitPrice: 100,
      discountPercentage: 0,
    });
    expect(PricingEngine.calculateVolumeDiscount(100, 10)).toEqual({
      unitPrice: 95,
      discountPercentage: 5,
    });
    expect(PricingEngine.calculateVolumeDiscount(100, 20)).toEqual({
      unitPrice: 90,
      discountPercentage: 10,
    });
    expect(PricingEngine.calculateVolumeDiscount(100, 50)).toEqual({
      unitPrice: 85,
      discountPercentage: 15,
    });
  });

  it('calculates membership tier discounts for bronze, silver, gold, and platinum', () => {
    expect(PricingEngine.calculateTierDiscount(200, 'bronze')).toBe(0);
    expect(PricingEngine.calculateTierDiscount(200, 'silver')).toBe(10);
    expect(PricingEngine.calculateTierDiscount(200, 'gold')).toBe(20);
    expect(PricingEngine.calculateTierDiscount(200, 'platinum')).toBe(30);
  });

  it('computes cart totals including discounts, shipping, tax, and floors taxable base at zero', () => {
    const summary = PricingEngine.calculateCartTotals({
      itemsSubtotal: 200,
      couponDiscount: 20,
      tierDiscount: 10,
      shippingFee: 15,
      stateCode: 'CA',
    });

    const expectedTax = Number((170 * STATE_TAX_RATES.CA).toFixed(2));
    expect(summary.totalDiscounts).toBe(30);
    expect(summary.taxableSubtotal).toBe(170);
    expect(summary.taxAmount).toBeCloseTo(expectedTax, 2);
    expect(summary.grandTotal).toBeCloseTo(170 + 15 + expectedTax, 2);

    const overDiscounted = PricingEngine.calculateCartTotals({
      itemsSubtotal: 50,
      couponDiscount: 80,
      tierDiscount: 10,
      shippingFee: 0,
      stateCode: 'CA',
    });
    expect(overDiscounted.taxableSubtotal).toBe(0);
    expect(overDiscounted.taxAmount).toBe(0);
    expect(overDiscounted.grandTotal).toBe(0);
  });
});
