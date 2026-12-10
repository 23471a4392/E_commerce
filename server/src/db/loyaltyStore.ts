import {
  LoyaltyAccount,
  LoyaltyTransaction,
  RewardRedemptionOption,
} from '../../../shared/types/loyalty';

const DEFAULT_REWARDS: RewardRedemptionOption[] = [
  {
    id: 'rew-5off',
    title: '$5 Store Credit Voucher',
    description: 'Redeem 500 points for $5 off your next order',
    pointsRequired: 500,
    discountType: 'fixed_amount',
    discountValue: 5,
    active: true,
  },
  {
    id: 'rew-15off',
    title: '$15 VIP Reward Voucher',
    description: 'Redeem 1,200 points for $15 off orders over $75',
    pointsRequired: 1200,
    discountType: 'fixed_amount',
    discountValue: 15,
    active: true,
  },
  {
    id: 'rew-20pct',
    title: '20% Exclusive Member Discount',
    description: 'Redeem 2,500 points for 20% off your entire cart',
    pointsRequired: 2500,
    discountType: 'percentage',
    discountValue: 20,
    active: true,
  },
  {
    id: 'rew-freeship',
    title: 'Free Express Shipping Pass',
    description: 'Redeem 350 points for complimentary express delivery',
    pointsRequired: 350,
    discountType: 'free_shipping',
    discountValue: 19.99,
    active: true,
  },
];

export class LoyaltyStore {
  public accounts: Map<string, LoyaltyAccount> = new Map();
  public transactions: LoyaltyTransaction[] = [];
  public rewards: Map<string, RewardRedemptionOption> = new Map();

  constructor() {
    this.seedDefaults();
  }

  public reset(): void {
    this.accounts.clear();
    this.transactions = [];
    this.rewards.clear();
    this.seedDefaults();
  }

  private seedDefaults(): void {
    for (const r of DEFAULT_REWARDS) {
      this.rewards.set(r.id, r);
    }
  }

  public getAccount(userId: string): LoyaltyAccount | undefined {
    return this.accounts.get(userId);
  }

  public saveAccount(account: LoyaltyAccount): LoyaltyAccount {
    this.accounts.set(account.userId, account);
    return account;
  }

  public appendTransaction(tx: LoyaltyTransaction): LoyaltyTransaction {
    this.transactions.push(tx);
    return tx;
  }

  public getTransactions(userId: string): LoyaltyTransaction[] {
    return this.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getRewards(): RewardRedemptionOption[] {
    return Array.from(this.rewards.values()).filter((r) => r.active);
  }

  public getRewardById(id: string): RewardRedemptionOption | undefined {
    return this.rewards.get(id);
  }
}

export const loyaltyStore = new LoyaltyStore();
