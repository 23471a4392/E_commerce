import { Request, Response } from 'express';
import { CouponService } from '../services/couponService';
import type { DiscountCoupon } from '../../../shared/types/cart';
import { PricingEngine } from '../../../shared/utils/pricing';
import { SHIPPING_METHODS } from '../../../shared/constants';
import { config } from '../config';
import { ValidationError } from '../../../shared/errors/AppError';

export async function validateCoupon(req: Request, res: Response): Promise<void> {
  const { code, subtotal } = req.body || {};
  const numericSubtotal = Number(subtotal ?? 0);
  if (!Number.isFinite(numericSubtotal) || numericSubtotal < 0) {
    throw new ValidationError('Subtotal must be a non-negative number.');
  }

  const evaluation = CouponService.evaluateCoupon(String(code || ''), numericSubtotal);
  res.json({ success: true, data: evaluation });
}

export async function getCartQuote(req: Request, res: Response): Promise<void> {
  const { itemsSubtotal, couponCode, shippingMethodId, stateCode, userTier } = req.body || {};
  const subtotal = Number(itemsSubtotal);
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    throw new ValidationError('itemsSubtotal must be a non-negative number.');
  }

  let couponDiscount = 0;
  let appliedCoupon: DiscountCoupon | null = null;
  if (couponCode) {
    const evalResult = CouponService.evaluateCoupon(String(couponCode), subtotal);
    couponDiscount = evalResult.discountAmount;
    appliedCoupon = evalResult.coupon;
  }

  const tierDiscount = userTier ? PricingEngine.calculateTierDiscount(subtotal, userTier) : 0;
  const method = SHIPPING_METHODS.find((m) => m.id === shippingMethodId) || SHIPPING_METHODS[0];
  const qualifiesForFreeStandard =
    method.id === 'standard' && subtotal >= config.freeShippingThreshold;
  const shippingFee = qualifiesForFreeStandard ? 0 : method.price;

  const totals = PricingEngine.calculateCartTotals({
    itemsSubtotal: subtotal,
    couponDiscount,
    tierDiscount,
    shippingFee,
    stateCode: String(stateCode || 'CA'),
  });

  res.json({
    success: true,
    data: {
      ...totals,
      appliedCoupon,
      shippingMethod: method,
      freeShippingThreshold: config.freeShippingThreshold,
      amountNeededForFreeShipping: Math.max(0, parseFloat((config.freeShippingThreshold - subtotal).toFixed(2))),
    },
  });
}

export async function listCoupons(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: CouponService.getAllCoupons() });
}

export async function createCoupon(req: Request, res: Response): Promise<void> {
  const created = CouponService.createCoupon(req.body || {});
  res.status(201).json({ success: true, data: created });
}

export async function deleteCoupon(req: Request, res: Response): Promise<void> {
  CouponService.deleteCoupon(String(req.params.code));
  res.json({ success: true, message: 'Coupon deleted' });
}
