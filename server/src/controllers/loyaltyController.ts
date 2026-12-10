import { Response } from 'express';
import { LoyaltyService } from '../services/loyaltyService';
import { AuthenticatedRequest } from '../middleware/auth';
import { UnauthorizedError, ValidationError } from '../../../shared/errors/AppError';

export async function getLoyaltyAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const account = LoyaltyService.getOrCreateAccount(req.user.id);
  res.json({ success: true, data: account });
}

export async function getLoyaltyHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const history = LoyaltyService.getHistory(req.user.id);
  res.json({ success: true, data: history });
}

export async function getRewardOptions(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ success: true, data: LoyaltyService.getRewardOptions() });
}

export async function redeemReward(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const { rewardId } = req.body || {};
  if (!rewardId) throw new ValidationError('rewardId is required.');
  const result = LoyaltyService.redeemReward(req.user.id, String(rewardId));
  res.json({ success: true, data: result });
}
