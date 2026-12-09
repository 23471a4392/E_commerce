import { db } from '../db/database';
import { DiscountCoupon } from '../../../shared/types/cart';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class CouponService {
  public static getAllCoupons(): DiscountCoupon[] {
    return db.getAllCoupons();
  }

  public static getCouponByCode(code: string): DiscountCoupon {
    if (!code || !code.trim()) {
      throw new ValidationError('Coupon code is required.');
    }
    const coupon = db.getCoupon(code);
    if (!coupon) {
      throw new NotFoundError('Promotional coupon', code);
    }
    return coupon;
  }

  public static evaluateCoupon(code: string, subtotal: number): { coupon: DiscountCoupon; discountAmount: number } {
    const coupon = this.getCouponByCode(code);

    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      throw new ValidationError(`Coupon '${coupon.code}' has expired.`);
    }
    if (coupon.minOrderAmount !== undefined && subtotal < coupon.minOrderAmount) {
      throw new ValidationError(
        `Coupon '${coupon.code}' requires a minimum subtotal of $${coupon.minOrderAmount.toFixed(2)}.`
      );
    }

    let discountAmount =
      coupon.discountType === 'percentage'
        ? (subtotal * coupon.discountValue) / 100
        : coupon.discountValue;

    if (coupon.maxDiscountAmount !== undefined) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
    discountAmount = Math.min(subtotal, Math.max(0, discountAmount));

    return {
      coupon,
      discountAmount: parseFloat(discountAmount.toFixed(2)),
    };
  }

  public static createCoupon(data: Partial<DiscountCoupon>): DiscountCoupon {
    if (!data.code || !data.discountValue || Number(data.discountValue) <= 0) {
      throw new ValidationError('Coupon code and positive discountValue are required.');
    }
    const coupon: DiscountCoupon = {
      code: data.code.toUpperCase().trim(),
      description: data.description?.trim() || '',
      discountType: data.discountType === 'fixed' ? 'fixed' : 'percentage',
      discountValue: Number(data.discountValue),
      minOrderAmount: data.minOrderAmount ? Number(data.minOrderAmount) : undefined,
      maxDiscountAmount: data.maxDiscountAmount ? Number(data.maxDiscountAmount) : undefined,
      expiresAt: data.expiresAt || '2028-12-31',
    };
    return db.createCoupon(coupon);
  }

  public static deleteCoupon(code: string): void {
    if (!db.deleteCoupon(code)) {
      throw new NotFoundError('Promotional coupon', code);
    }
  }
}
