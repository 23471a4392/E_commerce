import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Gift, History, Sparkles } from 'lucide-react';
import type {
  LoyaltyAccount,
  LoyaltyTransaction,
  RewardRedemptionOption,
} from '../../../shared/types';
import { Badge, Button, Skeleton } from '../components/ui';
import { useAuth, useToast } from '../context';
import { enterpriseService } from '../services';

export function LoyaltyPage(): React.ReactElement {
  const { isAuthenticated } = useAuth();
  const { success, error } = useToast();

  const [account, setAccount] = useState<LoyaltyAccount | null>(null);
  const [history, setHistory] = useState<LoyaltyTransaction[]>([]);
  const [rewards, setRewards] = useState<RewardRedemptionOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);

  const loadLoyalty = useCallback(async () => {
    setLoading(true);
    try {
      const options = await enterpriseService.getRewardOptions();
      setRewards(options);

      if (isAuthenticated) {
        const [acct, hist] = await Promise.all([
          enterpriseService.getLoyaltyAccount(),
          enterpriseService.getLoyaltyHistory(),
        ]);
        setAccount(acct);
        setHistory(hist);
      } else {
        setAccount(null);
        setHistory([]);
      }
    } catch (err) {
      error('Rewards unavailable', err instanceof Error ? err.message : 'Try again shortly.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, error]);

  useEffect(() => {
    loadLoyalty();
  }, [loadLoyalty]);

  const handleRedeem = async (reward: RewardRedemptionOption) => {
    if (!isAuthenticated) return;
    setRedeemingId(reward.id);
    try {
      await enterpriseService.redeemReward(reward.id);
      success('Reward redeemed', `${reward.title} unlocked with ${reward.pointsRequired} points.`);
      loadLoyalty();
    } catch (err) {
      error('Redemption failed', err instanceof Error ? err.message : 'Insufficient points.');
    } finally {
      setRedeemingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-brand-900 via-indigo-900 to-slate-900 p-8 text-white">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Oppenheimer Rewards Program
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Earn Points on Every Purchase
            </h1>
            <p className="text-sm text-brand-100/90">
              Climb from Bronze to Platinum for accelerated point multipliers, exclusive promo vouchers, and free expedited delivery.
            </p>
          </div>

          {account ? (
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 min-w-[260px] backdrop-blur space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-brand-200">
                  Current Tier
                </span>
                <Badge variant="warning">{account.currentTier.toUpperCase()}</Badge>
              </div>
              <p className="text-3xl font-extrabold">
                {account.pointsBalance.toLocaleString()} <span className="text-sm font-medium">pts</span>
              </p>
              <p className="text-xs text-brand-100/80">
                {account.tierMultiplier}x earning rate · {account.nextTierPointsNeeded.toLocaleString()} pts to next tier
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 space-y-3">
              <p className="text-sm font-semibold">Sign in to view your live balance</p>
              <Link
                to="/login"
                className="inline-flex items-center rounded-lg bg-white px-4 py-2 text-xs font-bold text-brand-950 hover:bg-brand-50"
              >
                Sign In to Redeem
              </Link>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="rewards-catalog-heading" className="space-y-5">
        <div className="flex items-center gap-2">
          <Gift className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 id="rewards-catalog-heading" className="text-2xl font-bold text-gray-900">
            Redeemable Rewards
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {rewards.map((reward) => {
              const canRedeem =
                Boolean(account) &&
                reward.active &&
                (account?.pointsBalance ?? 0) >= reward.pointsRequired;
              return (
                <article
                  key={reward.id}
                  className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Award className="h-5 w-5 text-brand-600" aria-hidden="true" />
                      <Badge variant="brand">{reward.pointsRequired.toLocaleString()} pts</Badge>
                    </div>
                    <h3 className="text-base font-bold text-gray-900">{reward.title}</h3>
                    <p className="text-xs text-gray-600 leading-relaxed">{reward.description}</p>
                  </div>

                  {isAuthenticated ? (
                    <Button
                      fullWidth
                      disabled={!canRedeem}
                      isLoading={redeemingId === reward.id}
                      onClick={() => handleRedeem(reward)}
                    >
                      {canRedeem ? 'Redeem Reward' : 'Not Enough Points'}
                    </Button>
                  ) : (
                    <Link
                      to="/login"
                      className="block w-full rounded-lg border border-gray-300 py-2 text-center text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Sign in to redeem
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {isAuthenticated && (
        <section aria-labelledby="rewards-history-heading" className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 id="rewards-history-heading" className="text-lg font-bold text-gray-900">
              Points Ledger
            </h2>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-gray-500">
              No points activity yet. Place an order to start earning rewards!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 px-3">Activity</th>
                    <th className="py-2 px-3">Points</th>
                    <th className="py-2 pl-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {history.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-3 text-xs text-gray-500">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-gray-900">{tx.description}</td>
                      <td
                        className={`py-2.5 px-3 font-bold ${
                          tx.points >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-gray-700">{tx.balanceAfter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
