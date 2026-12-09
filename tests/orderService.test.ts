import { describe, it, expect, beforeEach } from 'vitest';
import { OrderService } from '../server/src/services/orderService';
import { CouponService } from '../server/src/services/couponService';
import { db } from '../server/src/db/database';
import { ForbiddenError, InsufficientStockError, ValidationError } from '../shared/errors/AppError';
import type { Product } from '../shared/types/product';

const sampleProduct: Product = {
  id: 'p-1',
  slug: 'soundpro',
  title: 'SoundPro Headphones',
  description: 'ANC',
  basePrice: 150,
  categoryId: 'cat-1',
  categoryName: 'Electronics',
  brandId: 'b-1',
  brandName: 'Apex',
  images: [],
  thumbnail: '/img.png',
  rating: 4.8,
  reviewCount: 10,
  inStock: true,
  stockQuantity: 5,
  tags: [],
  variants: [],
  attributes: [],
  createdAt: '',
  updatedAt: '',
};

describe('OrderService', () => {
  beforeEach(() => {
    db.reset();
    db.createProduct({ ...sampleProduct });
    CouponService.createCoupon({
      code: 'SAVE10',
      description: '10% off',
      discountType: 'percentage',
      discountValue: 10,
      expiresAt: '2028-12-31',
    });
  });

  it('processes checkout, applies coupon & tax, and deducts stock', () => {
    const order = OrderService.processCheckout(
      {
        items: [
          {
            id: 'ci-1',
            productId: 'p-1',
            product: sampleProduct,
            unitPrice: 150,
            quantity: 2,
            totalPrice: 300,
          },
        ],
        shippingAddress: {
          fullName: 'Alex Mercer',
          email: 'alex@example.com',
          phone: '5551234567',
          street: '742 Evergreen Terrace',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94107',
          country: 'US',
        },
        shippingMethodId: 'standard',
        couponCode: 'SAVE10',
        paymentMethod: 'cash_on_delivery',
      },
      'usr-1'
    );

    expect(order.subtotal).toBe(300);
    expect(order.discountAmount).toBe(30);
    expect(order.shippingFee).toBe(0);
    expect(order.taxAmount).toBeGreaterThan(0);
    expect(db.getProductById('p-1')?.stockQuantity).toBe(3);

    expect(OrderService.getOrderByIdOrNumber(order.orderNumber).id).toBe(order.id);
    expect(OrderService.getOrdersByUser('usr-1')).toHaveLength(1);
  });

  it('enforces stock limits and restores stock on cancellation', () => {
    expect(() =>
      OrderService.processCheckout({
        items: [{ id: 'ci-1', productId: 'p-1', product: sampleProduct, unitPrice: 150, quantity: 10, totalPrice: 1500 }],
        shippingAddress: {
          fullName: 'Alex', email: 'alex@example.com', phone: '5551234567',
          street: '1 Main', city: 'SF', state: 'CA', postalCode: '94107', country: 'US',
        },
        shippingMethodId: 'standard',
        paymentMethod: 'paypal',
      })
    ).toThrow(InsufficientStockError);

    const order = OrderService.processCheckout(
      {
        items: [{ id: 'ci-1', productId: 'p-1', product: sampleProduct, unitPrice: 150, quantity: 2, totalPrice: 300 }],
        shippingAddress: {
          fullName: 'Alex', email: 'alex@example.com', phone: '5551234567',
          street: '1 Main', city: 'SF', state: 'CA', postalCode: '94107', country: 'US',
        },
        shippingMethodId: 'express',
        paymentMethod: 'paypal',
      },
      'usr-1'
    );
    expect(db.getProductById('p-1')?.stockQuantity).toBe(3);

    expect(() => OrderService.cancelOrder(order.id, 'other-user')).toThrow(ForbiddenError);

    const cancelled = OrderService.cancelOrder(order.id, 'usr-1');
    expect(cancelled.status).toBe('cancelled');
    expect(db.getProductById('p-1')?.stockQuantity).toBe(5);
  });

  it('rejects invalid checkout payloads', () => {
    expect(() =>
      OrderService.processCheckout({
        items: [],
        shippingAddress: {
          fullName: 'A', email: 'a@b.com', phone: '123', street: '1 Main', city: 'SF', state: 'CA', postalCode: '94107', country: 'US',
        },
        shippingMethodId: 'standard',
        paymentMethod: 'paypal',
      })
    ).toThrow(ValidationError);
  });
});
