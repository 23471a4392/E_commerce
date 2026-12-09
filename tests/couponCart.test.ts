import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';
import { CouponService } from '../server/src/services/couponService';
import { validateCoupon, getCartQuote } from '../server/src/controllers/cartController';
import { db } from '../server/src/db/database';
import { ValidationError } from '../shared/errors/AppError';

function mockRes() {
  const res: Partial<Response> & { statusCode: number; body?: unknown } = { statusCode: 200 };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res as Response;
  });
  res.json = vi.fn((payload: unknown) => {
    res.body = payload;
    return res as Response;
  });
  return res as Response & { statusCode: number; body?: unknown };
}

describe('CouponService & CartController', () => {
  beforeEach(() => {
    db.reset();
    CouponService.createCoupon({
      code: 'VIP25',
      description: '25% off',
      discountType: 'percentage',
      discountValue: 25,
      minOrderAmount: 100,
      maxDiscountAmount: 40,
      expiresAt: '2028-12-31',
    });
    CouponService.createCoupon({
      code: 'EXPIRED10',
      description: 'Expired',
      discountType: 'fixed',
      discountValue: 10,
      expiresAt: '2020-01-01',
    });
  });

  it('evaluates coupon caps, minimums, and expiration dates', () => {
    const res = CouponService.evaluateCoupon('vip25', 200);
    expect(res.discountAmount).toBe(40); // capped at maxDiscountAmount

    expect(() => CouponService.evaluateCoupon('vip25', 50)).toThrow(ValidationError);
    expect(() => CouponService.evaluateCoupon('EXPIRED10', 50)).toThrow(ValidationError);
  });

  it('returns cart quote and coupon validation from CartController', async () => {
    const res1 = mockRes();
    await validateCoupon({ body: { code: 'VIP25', subtotal: 120 } } as Request, res1);
    expect((res1.body as { data: { discountAmount: number } }).data.discountAmount).toBe(30);

    const res2 = mockRes();
    await getCartQuote(
      { body: { itemsSubtotal: 120, couponCode: 'VIP25', shippingMethodId: 'standard', stateCode: 'CA' } } as Request,
      res2
    );
    const data = (res2.body as { data: { grandTotal: number; shippingFee: number; taxAmount: number } }).data;
    expect(data.shippingFee).toBe(0);
    expect(data.taxAmount).toBeGreaterThan(0);
    expect(data.grandTotal).toBeGreaterThan(90);
  });
});
