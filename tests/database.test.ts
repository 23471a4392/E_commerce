import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryDatabase } from '../server/src/db/database';
import { InsufficientStockError } from '../shared/errors/AppError';
import type { Product } from '../shared/types/product';
import type { Order } from '../shared/types/order';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p-1',
    slug: 'alpha-headphones',
    title: 'Alpha Headphones',
    description: 'Studio wireless headphones',
    basePrice: 199.99,
    categoryId: 'cat-1',
    categoryName: 'Electronics',
    brandId: 'b-1',
    brandName: 'Apex',
    images: [],
    thumbnail: '/img.png',
    rating: 4.5,
    reviewCount: 0,
    inStock: true,
    stockQuantity: 10,
    tags: ['audio', 'wireless'],
    variants: [],
    attributes: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('InMemoryDatabase DAL', () => {
  let database: InMemoryDatabase;

  beforeEach(() => {
    database = new InMemoryDatabase();
  });

  it('indexes products by ID and slug cleanly on create, update, and delete', () => {
    database.createProduct(makeProduct());
    expect(database.getProductBySlug('alpha-headphones')?.id).toBe('p-1');

    database.updateProduct('p-1', { slug: 'alpha-pro', basePrice: 249.99 });
    expect(database.getProductBySlug('alpha-headphones')).toBeUndefined();
    expect(database.getProductBySlug('alpha-pro')?.basePrice).toBe(249.99);

    expect(database.deleteProduct('p-1')).toBe(true);
    expect(database.getProductBySlug('alpha-pro')).toBeUndefined();
  });

  it('recalculates average product rating when reviews are added or deleted', () => {
    database.createProduct(makeProduct());
    database.addReview({
      id: 'r-1', productId: 'p-1', userId: 'u-1', userName: 'Alex',
      rating: 5, title: 'Great', comment: 'Loved it', createdAt: '2026-01-02T00:00:00Z',
      isVerifiedPurchase: true, helpfulCount: 0,
    });
    database.addReview({
      id: 'r-2', productId: 'p-1', userId: 'u-2', userName: 'Sam',
      rating: 3, title: 'Okay', comment: 'Decent', createdAt: '2026-01-03T00:00:00Z',
      isVerifiedPurchase: true, helpfulCount: 0,
    });

    expect(database.getProductById('p-1')?.rating).toBe(4);
    expect(database.getProductById('p-1')?.reviewCount).toBe(2);

    database.deleteReview('r-2');
    expect(database.getProductById('p-1')?.rating).toBe(5);
    expect(database.getProductById('p-1')?.reviewCount).toBe(1);
  });

  it('enforces stock availability and computes live analytics from orders', () => {
    database.createProduct(makeProduct({ stockQuantity: 3 }));
    const order: Order = {
      id: 'ord-1',
      orderNumber: 'OPP-100001',
      userId: 'u-1',
      customerName: 'Alex',
      customerEmail: 'alex@example.com',
      items: [{
        id: 'oi-1', productId: 'p-1', productTitle: 'Alpha Headphones',
        productImage: '/img.png', unitPrice: 100, quantity: 2, totalPrice: 200,
      }],
      shippingAddress: {
        fullName: 'Alex', email: 'alex@example.com', phone: '5551234567',
        street: '1 Main', city: 'SF', state: 'CA', postalCode: '94107', country: 'US',
      },
      shippingMethod: 'standard',
      paymentDetails: { method: 'credit_card', transactionId: 'tx-1', status: 'paid' },
      subtotal: 200, discountAmount: 0, shippingFee: 0, taxAmount: 16, totalAmount: 216,
      status: 'processing',
      createdAt: '2026-03-10T12:00:00.000Z',
      updatedAt: '2026-03-10T12:00:00.000Z',
    };

    database.createOrder(order, true);
    expect(database.getProductById('p-1')?.stockQuantity).toBe(1);

    expect(() => database.createOrder({ ...order, id: 'ord-2' }, true)).toThrow(InsufficientStockError);

    const metrics = database.getDashboardMetrics();
    expect(metrics.totalRevenue).toBe(216);
    expect(metrics.totalOrders).toBe(1);
    expect(database.getCategoryRevenueData()[0].categoryName).toBe('Electronics');
    expect(database.getTopProducts(1)[0].totalUnitsSold).toBe(2);
  });
});
