import React, { useState } from 'react';
import { CheckCircle2, Star, ThumbsUp } from 'lucide-react';
import type { ProductReview } from '../../../../shared/types';
import { useAuth, useToast } from '../../context';
import { productService } from '../../services';
import { Badge, Button, RatingStars } from '../ui';

export interface ProductReviewsProps {
  productId: string;
  reviews: ProductReview[];
  averageRating: number;
  totalReviews: number;
  histogram: Record<number, number>;
  onReviewAdded: (review: ProductReview) => void;
  onHelpfulUpdated: (updated: ProductReview) => void;
}

export function ProductReviews({
  productId,
  reviews,
  averageRating,
  totalReviews,
  histogram,
  onReviewAdded,
  onHelpfulUpdated,
}: ProductReviewsProps): React.ReactElement {
  const { isAuthenticated } = useAuth();
  const { success, error } = useToast();

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !comment.trim()) {
      error('Incomplete review', 'Please enter both a review headline and your comments.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await productService.createReview({
        productId,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      onReviewAdded(created);
      setTitle('');
      setComment('');
      setRating(5);
      success('Review submitted', 'Thank you for sharing your feedback.');
    } catch (err) {
      error('Failed to submit review', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpful = async (reviewId: string) => {
    try {
      const updated = await productService.markReviewHelpful(reviewId);
      onHelpfulUpdated(updated);
    } catch (err) {
      error('Unable to mark helpful', err instanceof Error ? err.message : 'Try again later.');
    }
  };

  return (
    <section aria-labelledby="pdp-reviews-heading" className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4 rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <h2 id="pdp-reviews-heading" className="text-xl font-bold text-gray-900">
            Customer Reviews
          </h2>
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-extrabold text-gray-900">
              {averageRating.toFixed(1)}
            </span>
            <div>
              <RatingStars rating={averageRating} reviewCount={totalReviews} size="md" />
              <p className="mt-1 text-xs text-gray-500">
                Based on {totalReviews} verified rating{totalReviews === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = histogram[stars] || 0;
              const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
              return (
                <div key={stars} className="flex items-center gap-2 text-xs">
                  <span className="w-8 font-medium text-gray-700">{stars} ★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-gray-500">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          {isAuthenticated && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-gray-900">Write a Review</h3>
              <div>
                <span className="block text-xs font-medium text-gray-700 mb-1.5">Your Rating</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} star${value === 1 ? '' : 's'}`}
                      className="p-1"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          value <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="review-title" className="block text-xs font-medium text-gray-700 mb-1">
                  Headline
                </label>
                <input
                  id="review-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Summarize your experience"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="review-comment" className="block text-xs font-medium text-gray-700 mb-1">
                  Review Details
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="What stood out about build quality, shipping, or performance?"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <Button type="submit" isLoading={submitting}>
                Submit Review
              </Button>
            </form>
          )}

          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
              No reviews yet. Be the first customer to review this item.
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <RatingStars rating={rev.rating} />
                      <h4 className="font-semibold text-gray-900">{rev.title}</h4>
                    </div>
                    {rev.isVerifiedPurchase && (
                      <Badge variant="success">
                        <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                        Verified Purchase
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm text-gray-700 leading-relaxed">{rev.comment}</p>

                  {rev.adminReply && (
                    <div className="rounded-xl border border-brand-100 bg-brand-50/70 p-3 text-xs text-brand-950">
                      <span className="font-semibold">Store Response: </span>
                      {rev.adminReply.message}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 text-xs text-gray-500">
                    <span>
                      By <strong className="text-gray-700">{rev.userName}</strong> ·{' '}
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleHelpful(rev.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      Helpful ({rev.helpfulCount})
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
