import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database';
import { ProductReview } from '../../../shared/types/product';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export interface ReviewSummary {
  averageRating: number;
  totalReviews: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  reviews: ProductReview[];
}

export class ReviewService {
  public static getReviewsForProduct(productId: string): ReviewSummary {
    const reviews = db.getReviewsByProduct(productId);
    const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;

    for (const r of reviews) {
      sum += r.rating;
      const bucket = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
      distribution[bucket] += 1;
    }

    return {
      averageRating: reviews.length > 0 ? parseFloat((sum / reviews.length).toFixed(1)) : 0,
      totalReviews: reviews.length,
      distribution,
      reviews,
    };
  }

  public static createReview(data: {
    productId: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    rating: number;
    title: string;
    comment: string;
  }): ProductReview {
    if (!data.productId || !data.title?.trim() || !data.comment?.trim()) {
      throw new ValidationError('productId, title, and comment are required.');
    }
    const rating = Number(data.rating);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw new ValidationError('Rating must be between 1 and 5.');
    }

    const review: ProductReview = {
      id: `rev-${uuidv4().slice(0, 8)}`,
      productId: data.productId,
      userId: data.userId,
      userName: data.userName,
      userAvatar: data.userAvatar,
      rating,
      title: data.title.trim(),
      comment: data.comment.trim(),
      createdAt: new Date().toISOString(),
      isVerifiedPurchase: true,
      helpfulCount: 0,
    };

    return db.addReview(review);
  }

  public static markHelpful(reviewId: string): ProductReview {
    const existing = db.getReviewById(reviewId);
    if (!existing) throw new NotFoundError('Review', reviewId);
    return db.updateReview(reviewId, { helpfulCount: existing.helpfulCount + 1 })!;
  }

  public static addAdminReply(reviewId: string, message: string): ProductReview {
    if (!message?.trim()) throw new ValidationError('Reply message is required.');
    const existing = db.getReviewById(reviewId);
    if (!existing) throw new NotFoundError('Review', reviewId);
    return db.updateReview(reviewId, {
      adminReply: { message: message.trim(), repliedAt: new Date().toISOString() },
    })!;
  }

  public static deleteReview(reviewId: string): void {
    if (!db.deleteReview(reviewId)) {
      throw new NotFoundError('Review', reviewId);
    }
  }
}
