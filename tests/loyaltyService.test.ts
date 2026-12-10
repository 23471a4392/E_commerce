import { describe, it, expect, beforeEach } from 'vitest';
import { LoyaltyService } from '../server/src/services/loyaltyService';
import { loyaltyStore } from '../server/src/db/loyaltyStore';
import { db } from '../server/src/db/database';
import { ValidationError } from '../shared/errors/AppError';

describe('LoyaltyService', () => {
  beforeEach(() => {
    db.reset();
    loyaltyStore.reset();
  });

  it('auto-enrolls user, earns points, upgrades tier, and redeems a reward voucher', () => {
    const initial = LoyaltyService.getOrCreateAccount('usr-1');
    expect(initial.currentTier).toBe('bronze');
    expect(initial.pointsBalance).toBe(100);

    // $120 order = 1200 pts -> upgrades to silver (1000+ pts)
    const afterOrder = LoyaltyService.earnPointsFromOrder('usr-1', 120, 'ord-1');
    expect(afterOrder.currentTier).toBe('silver');
    expect(afterOrder.pointsBalance).toBe(1300);

    const redemption = LoyaltyService.redeemReward('usr-1', 'rew-5off');
    expect(redemption.account.pointsBalance).toBe(800);
    expect(redemption.couponCode).toMatch(/^LOY-/);
    expect(db.getCoupon(redemption.couponCode)?.discountValue).toBe(5);

    const history = LoyaltyService.getHistory('usr-1');
    expect(history.some((h) => h.type === 'tier_upgrade')).toBe(true);
    expect(history.some((h) => h.type === 'redeem_discount')).toBe(true);
  });

  it('prevents redeeming rewards without enough points', () => {
    LoyaltyService.getOrCreateAccount('usr-2');
    expect(() => LoyaltyService.redeemReward('usr-2', 'rew-20pct')).toThrow(ValidationError);
  });
});
