import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database';
import { config } from '../config';
import { CouponService } from './couponService';
import { LoyaltyService } from './loyaltyService';
import { CheckoutPayload, Order, OrderItem } from '../../../shared/types/order';
import { PricingEngine } from '../../../shared/utils/pricing';
import { ValidationUtils } from '../../../shared/utils/validation';
import { SHIPPING_METHODS, isValidOrderTransition } from '../../../shared/constants';
import { ForbiddenError, NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class OrderService {
  public static processCheckout(payload: CheckoutPayload, userId?: string): Order {
    if (!payload.items || payload.items.length === 0) {
      throw new ValidationError('Cart items cannot be empty.');
    }
    if (!payload.shippingAddress || !payload.shippingAddress.street || !payload.shippingAddress.city) {
      throw new ValidationError('Valid shipping destination address is required.');
    }
    if (!ValidationUtils.isValidEmail(payload.shippingAddress.email)) {
      throw new ValidationError('A valid contact email is required for shipping updates.');
    }
    if (payload.paymentMethod === 'credit_card' && payload.cardNumber) {
      if (!ValidationUtils.isValidLuhnCreditCard(payload.cardNumber)) {
        throw new ValidationError('Invalid credit card number.');
      }
    }

    const subtotal = payload.items.reduce((sum, item) => {
      if (item.quantity <= 0) throw new ValidationError('Item quantity must be at least 1.');
      return sum + item.unitPrice * item.quantity;
    }, 0);

    let discountAmount = 0;
    if (payload.couponCode) {
      const evaluated = CouponService.evaluateCoupon(payload.couponCode, subtotal);
      discountAmount = evaluated.discountAmount;
    }

    const shippingMethod =
      SHIPPING_METHODS.find((m) => m.id === payload.shippingMethodId) || SHIPPING_METHODS[0];
    const shippingFee =
      shippingMethod.id === 'standard' && subtotal >= config.freeShippingThreshold
        ? 0
        : shippingMethod.price;

    const totals = PricingEngine.calculateCartTotals({
      itemsSubtotal: subtotal,
      couponDiscount: discountAmount,
      shippingFee,
      stateCode: payload.shippingAddress.state || 'CA',
    });

    const orderItems: OrderItem[] = payload.items.map((item) => ({
      id: `oi-${uuidv4().slice(0, 8)}`,
      productId: item.productId,
      productTitle: item.product.title,
      productImage: item.product.thumbnail,
      variantName: item.selectedVariant?.name,
      attributes: item.selectedAttributes,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      totalPrice: parseFloat((item.unitPrice * item.quantity).toFixed(2)),
    }));

    const cardBrandRaw = payload.cardNumber ? ValidationUtils.detectCardBrand(payload.cardNumber) : 'visa';
    const cardBrand = cardBrandRaw === 'unknown' ? 'Card' : cardBrandRaw.toUpperCase();

    const now = new Date().toISOString();
    const orderNumber = `OPP-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: Order = {
      id: `ord-${uuidv4()}`,
      orderNumber,
      userId: userId || 'guest-user',
      customerName: payload.shippingAddress.fullName,
      customerEmail: payload.shippingAddress.email,
      items: orderItems,
      shippingAddress: payload.shippingAddress,
      shippingMethod: `${shippingMethod.name} (${shippingMethod.estimatedDays})`,
      paymentDetails: {
        method: payload.paymentMethod,
        cardLastFour: payload.cardNumber ? payload.cardNumber.replace(/\D/g, '').slice(-4) : undefined,
        cardBrand,
        transactionId: `txn_${uuidv4().slice(0, 12)}`,
        status: payload.paymentMethod === 'cash_on_delivery' ? 'pending' : 'paid',
        paidAt: payload.paymentMethod === 'cash_on_delivery' ? undefined : now,
      },
      subtotal: totals.itemsSubtotal,
      discountAmount: totals.totalDiscounts,
      couponCode: payload.couponCode?.toUpperCase().trim(),
      shippingFee: totals.shippingFee,
      taxAmount: totals.taxAmount,
      totalAmount: totals.grandTotal,
      status: 'processing',
      trackingNumber: `TRK-${Math.floor(10000000 + Math.random() * 90000000)}`,
      carrier: shippingMethod.id === 'standard' ? 'UPS Ground' : 'FedEx Express',
      estimatedDeliveryDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      createdAt: now,
      updatedAt: now,
    };

    const created = db.createOrder(newOrder, true);
    if (userId && userId !== 'guest-user' && created.subtotal > 0) {
      LoyaltyService.earnPointsFromOrder(userId, created.subtotal, created.id);
    }
    return created;
  }

  public static getOrderByIdOrNumber(idOrNumber: string): Order {
    const order = db.getOrderById(idOrNumber) || db.getOrderByNumber(idOrNumber);
    if (!order) throw new NotFoundError('Order', idOrNumber);
    return order;
  }

  public static getOrdersByUser(userId: string): Order[] {
    return db.getOrdersByUser(userId);
  }

  public static cancelOrder(orderId: string, requesterId: string, isAdmin: boolean = false): Order {
    const order = db.getOrderById(orderId);
    if (!order) throw new NotFoundError('Order', orderId);
    if (!isAdmin && order.userId !== requesterId) {
      throw new ForbiddenError('You are not authorized to cancel this order.');
    }
    if (!isValidOrderTransition(order.status, 'cancelled')) {
      throw new ValidationError(`Order in status '${order.status}' cannot be cancelled.`);
    }

    // Restore product stock upon cancellation
    for (const item of order.items) {
      const product = db.getProductById(item.productId);
      if (product) {
        const restoredStock = product.stockQuantity + item.quantity;
        db.updateProduct(product.id, {
          stockQuantity: restoredStock,
          inStock: restoredStock > 0,
        });
      }
    }

    return db.updateOrderStatus(order.id, 'cancelled')!;
  }
}
