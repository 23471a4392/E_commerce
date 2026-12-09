import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';
import { ReviewService } from '../server/src/services/reviewService';
import {
  getProductReviews,
  createReview,
  markReviewHelpful,
  replyToReview,
  deleteReview,
} from '../server/src/controllers/reviewController';
import { AuthenticatedRequest } from '../server/src/middleware/auth';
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

describe('ReviewService & ReviewController', () => {
  beforeEach(() => {
    db.reset();
    db.createProduct({
      id: 'p-1', slug: 'item', title: 'Item', description: '', basePrice: 100,
      categoryId: 'cat-1', categoryName: 'Electronics', brandId: 'b-1', brandName: 'Apex',
      images: [], thumbnail: '', rating: 0, reviewCount: 0, inStock: true, stockQuantity: 5,
      tags: [], variants: [], attributes: [], createdAt: '', updatedAt: '',
    });
  });

  it('creates reviews, builds rating histogram, tracks helpfulness & admin replies', async () => {
    const user = {
      id: 'u-1', email: 'u@example.com', name: 'Sam', role: 'customer' as const,
      addresses: [], wishlistProductIds: [], createdAt: '',
    };

    const cRes = mockRes();
    await createReview(
      { user, body: { productId: 'p-1', rating: 5, title: 'Awesome', comment: 'Works great' } } as unknown as AuthenticatedRequest,
      cRes
    );
    expect(cRes.statusCode).toBe(201);
    const revId = (cRes.body as { data: { id: string } }).data.id;

    const hRes = mockRes();
    await markReviewHelpful({ params: { id: revId } } as unknown as Request, hRes);
    expect((hRes.body as { data: { helpfulCount: number } }).data.helpfulCount).toBe(1);

    const repRes = mockRes();
    await replyToReview({ params: { id: revId }, body: { message: 'Thank you!' } } as unknown as Request, repRes);
    expect((repRes.body as { data: { adminReply: { message: string } } }).data.adminReply.message).toBe('Thank you!');

    const listRes = mockRes();
    await getProductReviews({ params: { productId: 'p-1' } } as unknown as Request, listRes);
    const summary = (listRes.body as { summary: { averageRating: number; distribution: Record<number, number> } }).summary;
    expect(summary.averageRating).toBe(5);
    expect(summary.distribution[5]).toBe(1);

    const delRes = mockRes();
    await deleteReview({ params: { id: revId } } as unknown as Request, delRes);
    expect(ReviewService.getReviewsForProduct('p-1').totalReviews).toBe(0);
  });

  it('rejects out-of-range ratings', () => {
    expect(() =>
      ReviewService.createReview({
        productId: 'p-1', userId: 'u-1', userName: 'Sam', rating: 6, title: 'Bad', comment: 'Too high',
      })
    ).toThrow(ValidationError);
  });
});
