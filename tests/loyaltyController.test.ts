import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Response } from 'express';
import {
  getLoyaltyAccount,
  getLoyaltyHistory,
  getRewardOptions,
  redeemReward,
} from '../server/src/controllers/loyaltyController';
import { OrderService } from '../server/src/services/orderService';
import { AuthenticatedRequest } from '../server/src/middleware/auth';
import { loyaltyStore } from '../server/src/db/loyaltyStore';
import { db } from '../server/src/db/database';
import type { Product } from '../shared/types/product';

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

const prod: Product = {
  id: 'p-1', slug: 'watch', title: 'Watch', description: '', basePrice: 100,
  categoryId: 'c1', categoryName: 'Tech', brandId: 'b1', brandName: 'Quantum',
  images: [], thumbnail: '', rating: 4.8, reviewCount: 2, inStock: true, stockQuantity: 10,
  tags: [], variants: [], attributes: [], createdAt: '', updatedAt: '',
};

describe('LoyaltyController & Order Points Hook', () => {
  beforeEach(() => {
    db.reset();
    loyaltyStore.reset();
    db.createProduct({ ...prod });
  });

  it('awards points automatically on checkout and redeems via controller', async () => {
    const user = {
      id: 'usr-1', email: 'alex@example.com', name: 'Alex', role: 'customer' as const,
      addresses: [], wishlistProductIds: [], createdAt: '',
    };

    OrderService.processCheckout(
      {
        items: [{ id: 'ci-1', productId: 'p-1', product: prod, unitPrice: 100, quantity: 1, totalPrice: 100 }],
        shippingAddress: {
          fullName: 'Alex', email: 'alex@example.com', phone: '5551234567',
          street: '1 Main', city: 'SF', state: 'CA', postalCode: '94107', country: 'US',
        },
        shippingMethodId: 'standard',
        paymentMethod: 'paypal',
      },
      user.id
    );

    const accRes = mockRes();
    await getLoyaltyAccount({ user } as unknown as AuthenticatedRequest, accRes);
    expect((accRes.body as { data: { pointsBalance: number } }).data.pointsBalance).toBe(1100);

    const optRes = mockRes();
    await getRewardOptions({} as unknown as AuthenticatedRequest, optRes);
    expect((optRes.body as { data: unknown[] }).data.length).toBeGreaterThanOrEqual(4);

    const redRes = mockRes();
    await redeemReward({ user, body: { rewardId: 'rew-5off' } } as unknown as AuthenticatedRequest, redRes);
    expect((redRes.body as { data: { account: { pointsBalance: number } } }).data.account.pointsBalance).toBe(600);

    const histRes = mockRes();
    await getLoyaltyHistory({ user } as unknown as AuthenticatedRequest, histRes);
    expect((histRes.body as { data: unknown[] }).data.length).toBeGreaterThanOrEqual(3);
  });
});
