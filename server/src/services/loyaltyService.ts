import { v4 as uuidv4 } from 'uuid';
import { loyaltyStore } from '../db/loyaltyStore';
import { CouponService } from './couponService';
import {
  LoyaltyAccount,
  LoyaltyTransaction,
  RewardRedemptionOption,
} from '../../../shared/types/loyalty';
import { LOYALTY_TIER_RULES, resolveLoyaltyTier } from '../../../shared/constants';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class LoyaltyService {
  public static getOrCreateAccount(userId: string): LoyaltyAccount {
    const existing = loyaltyStore.getAccount(userId);
    if (existing) return existing;

    const silverRule = LOYALTY_TIER_RULES[1];
    const account: LoyaltyAccount = {
      userId,
      pointsBalance: 100, // Welcome signup bonus
      lifetimePointsEarned: 100,
      currentTier: 'bronze',
      tierMultiplier: 1.0,
      nextTierPointsNeeded: Math.max(0, silverRule.minLifetimePoints - 100),
      joinedAt: new Date().toISOString(),
    };

    loyaltyStore.saveAccount(account);
    loyaltyStore.appendTransaction({
      id: `ltx-${uuidv4().slice(0, 8)}`,
      userId,
      type: 'bonus_promo',
      points: 100,
      balanceAfter: 100,
      description: 'Welcome Loyalty Enrollment Bonus',
      createdAt: new Date().toISOString(),
    });
    return account;
  }

  public static earnPointsFromOrder(userId: string, orderAmountUSD: number, orderId: string): LoyaltyAccount {
    if (orderAmountUSD <= 0) {
      throw new ValidationError('Order amount must be positive to earn loyalty points.');
    }

    const account = this.getOrCreateAccount(userId);
    const rule = resolveLoyaltyTier(account.lifetimePointsEarned);
    const earned = Math.max(1, Math.floor(orderAmountUSD * 10 * rule.multiplier));

    const nextBalance = account.pointsBalance + earned;
    const nextLifetime = account.lifetimePointsEarned + earned;
    const nextRule = resolveLoyaltyTier(nextLifetime);
    const nextTierIdx = LOYALTY_TIER_RULES.findIndex((r) => r.tier === nextRule.tier) + 1;
    const nextTierTarget = LOYALTY_TIER_RULES[nextTierIdx]?.minLifetimePoints;

    const updated: LoyaltyAccount = {
      ...account,
      pointsBalance: nextBalance,
      lifetimePointsEarned: nextLifetime,
      currentTier: nextRule.tier,
      tierMultiplier: nextRule.multiplier,
      nextTierPointsNeeded: nextTierTarget ? Math.max(0, nextTierTarget - nextLifetime) : 0,
    };

    loyaltyStore.saveAccount(updated);
    loyaltyStore.appendTransaction({
      id: `ltx-${uuidv4().slice(0, 8)}`,
      userId,
      type: 'earn_order',
      points: earned,
      balanceAfter: nextBalance,
      referenceId: orderId,
      description: `Earned ${earned} pts (${rule.multiplier}x) on order`,
      createdAt: new Date().toISOString(),
    });

    if (nextRule.tier !== account.currentTier) {
      loyaltyStore.appendTransaction({
        id: `ltx-${uuidv4().slice(0, 8)}`,
        userId,
        type: 'tier_upgrade',
        points: 0,
        balanceAfter: nextBalance,
        description: `Upgraded to ${nextRule.tier.toUpperCase()} tier!`,
        createdAt: new Date().toISOString(),
      });
    }

    return updated;
  }

  public static redeemReward(userId: string, rewardId: string): {
    account: LoyaltyAccount;
    couponCode: string;
    reward: RewardRedemptionOption;
  } {
    const account = this.getOrCreateAccount(userId);
    const reward = loyaltyStore.getRewardById(rewardId);
    if (!reward || !reward.active) {
      throw new NotFoundError('Reward option', rewardId);
    }
    if (account.pointsBalance < reward.pointsRequired) {
      throw new ValidationError(
        `Insufficient points: requires ${reward.pointsRequired}, current balance is ${account.pointsBalance}.`
      );
    }

    const nextBalance = account.pointsBalance - reward.pointsRequired;
    const updated: LoyaltyAccount = {
      ...account,
      pointsBalance: nextBalance,
    };
    loyaltyStore.saveAccount(updated);

    const couponCode = `LOY-${uuidv4().slice(0, 6).toUpperCase()}`;
    CouponService.createCoupon({
      code: couponCode,
      description: reward.title,
      discountType: reward.discountType === 'percentage' ? 'percentage' : 'fixed',
      discountValue: reward.discountValue,
      expiresAt: '2028-12-31',
    });

    loyaltyStore.appendTransaction({
      id: `ltx-${uuidv4().slice(0, 8)}`,
      userId,
      type: 'redeem_discount',
      points: -reward.pointsRequired,
      balanceAfter: nextBalance,
      referenceId: couponCode,
      description: `Redeemed ${reward.title} (${couponCode})`,
      createdAt: new Date().toISOString(),
    });

    return { account: updated, couponCode, reward };
  }

  public static getHistory(userId: string): LoyaltyTransaction[] {
    return loyaltyStore.getTransactions(userId);
  }

  public static getRewardOptions(): RewardRedemptionOption[] {
    return loyaltyStore.getRewards();
  }
}
