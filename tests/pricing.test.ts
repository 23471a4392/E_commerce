import { describe, it, expect } from "vitest";
import {
  computePricing,
  applyCoupon,
  applyLoyaltyDiscount,
  calculateTax,
  calculateShipping,
  convertCurrency,
} from "../shared/utils/pricingEngine";

describe("Pricing Engine", () => {
  it("computes basic pricing", () => {
    const result = computePricing({
      basePrice: 100,
      quantity: 2,
      region: "US",
      currency: "USD"
    });
    expect(result.subtotal).toBe(200);
    expect(result.tax).toBeGreaterThan(0);
    expect(result.total).toBeGreaterThan(result.subtotal);
  });

  it("applies WELCOME10 coupon", () => {
    const disc = applyCoupon(100, "WELCOME10");
    expect(disc).not.toBeNull();
    expect(disc!.amount).toBe(10);
  });

  it("calculates tax correctly", () => {
    expect(calculateTax(100, "US")).toBe(8);
    expect(calculateTax(100, "UK")).toBe(20);
    expect(calculateTax(100, "US", true)).toBe(0);
  });

  it("calculates free shipping above threshold", () => {
    expect(calculateShipping(1, "standard", 80)).toBe(0);
    expect(calculateShipping(1, "standard", 50)).toBeGreaterThan(0);
  });

  it("handles flash sale", () => {
    const result = computePricing({
      basePrice: 100,
      quantity: 1,
      isFlashSale: true,
      flashSaleDiscount: 20
    });
    expect(result.discounts.some(d => d.type === "flash")).toBe(true);
  });

  it("enforces coupon minimum order, maxDiscount cap, and category restrictions", () => {
    expect(applyCoupon(40, "FLASH20")).toBeNull();
    const capped = applyCoupon(400, "FLASH20");
    expect(capped?.amount).toBe(50);

    expect(applyCoupon(100, "BUNDLE10", "electronics")?.amount).toBe(10);
    expect(applyCoupon(100, "BUNDLE10", "home")).toBeNull();
    expect(applyCoupon(100, "NONEXISTENT")).toBeNull();
  });

  it("converts currencies and calculates multi-item express/overnight shipping", () => {
    const eur = convertCurrency(100, "USD", "EUR");
    expect(eur).toBeCloseTo(92, 2);

    expect(calculateShipping(3, "express", 100)).toBeCloseTo(17.99, 2);
    expect(calculateShipping(1, "express", 150)).toBe(0);
    expect(calculateShipping(2, "overnight", 100)).toBeCloseTo(29.99, 2);
    expect(calculateShipping(1, "overnight", 300)).toBe(0);
  });

  it("stacks loyalty tiers, coupons, loyalty points, gift cards, and currency in computePricing", () => {
    expect(applyLoyaltyDiscount(200, "bronze")).toBeNull();
    expect(applyLoyaltyDiscount(200, "platinum")?.amount).toBe(30);

    const summary = computePricing({
      basePrice: 120,
      quantity: 2,
      userTier: "gold",
      couponCode: "VIP25",
      loyaltyPointsToRedeem: 500,
      giftCardBalance: 20,
      shippingMethod: "express",
      region: "CA",
      currency: "USD",
    });

    expect(summary.subtotal).toBe(137);
    expect(summary.giftCardApplied).toBe(20);
    expect(summary.loyaltyRedeemed).toBe(500);
    expect(summary.discounts.length).toBeGreaterThanOrEqual(4);
    expect(summary.appliedRules.length).toBeGreaterThan(0);
    expect(summary.loyaltyEarned).toBeGreaterThan(0);
    expect(summary.total).toBeGreaterThanOrEqual(0);
  });
});
