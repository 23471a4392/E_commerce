import { Request, Response } from 'express';
import { ReviewService } from '../services/reviewService';
import { AuthenticatedRequest } from '../middleware/auth';
import { UnauthorizedError } from '../../../shared/errors/AppError';

export async function getProductReviews(req: Request, res: Response): Promise<void> {
  const summary = ReviewService.getReviewsForProduct(String(req.params.productId));
  res.json({ success: true, data: summary.reviews, summary });
}

export async function createReview(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required to post a review.');
  const { productId, rating, title, comment } = req.body || {};
  const created = ReviewService.createReview({
    productId,
    userId: req.user.id,
    userName: req.user.name,
    userAvatar: req.user.avatarUrl,
    rating: Number(rating),
    title,
    comment,
  });
  res.status(201).json({ success: true, data: created });
}

export async function markReviewHelpful(req: Request, res: Response): Promise<void> {
  const updated = ReviewService.markHelpful(String(req.params.id));
  res.json({ success: true, data: updated });
}

export async function replyToReview(req: Request, res: Response): Promise<void> {
  const updated = ReviewService.addAdminReply(String(req.params.id), String(req.body?.message || ''));
  res.json({ success: true, data: updated });
}

export async function deleteReview(req: Request, res: Response): Promise<void> {
  ReviewService.deleteReview(String(req.params.id));
  res.json({ success: true, message: 'Review deleted' });
}
