import { db } from '../db/database';
import {
  FulfillmentOrder,
  FulfillmentStatus,
  CarrierRate,
  advanceFulfillmentStatus,
  calculateShippingRates,
  estimateDeliverySLA,
  packSlipSummary,
  selectWarehouse,
} from '../../../shared/utils/fulfillmentEngine';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';
import { OrderStatus } from '../../../shared/types/order';

export class EnterpriseFulfillmentService {
  private static shipments: Map<string, FulfillmentOrder> = new Map();

  public static reset(): void {
    this.shipments.clear();
  }

  public static quoteCarrierRates(
    totalWeightOz: number,
    service: 'standard' | 'express' | 'overnight' = 'standard',
    destinationState?: string
  ): CarrierRate[] {
    if (totalWeightOz <= 0) {
      throw new ValidationError('Shipment weight in ounces must be positive.');
    }
    return calculateShippingRates(totalWeightOz, service, destinationState);
  }

  public static createShipmentForOrder(
    orderId: string,
    requestedService: 'standard' | 'express' | 'overnight' = 'standard',
    carrier: string = 'FEDEX'
  ): FulfillmentOrder {
    const order = db.getOrderById(orderId);
    if (!order) throw new NotFoundError('Order', orderId);

    const existing = this.shipments.get(order.id);
    if (existing) return existing;

    const fulfillmentOrder: FulfillmentOrder = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.userId,
      items: order.items.map((item) => ({
        productId: item.productId,
        sku: `SKU-${item.productId.toUpperCase()}`,
        title: item.productTitle,
        quantity: item.quantity,
        quantityFulfilled: 0,
        weightOz: 16 * item.quantity,
      })),
      shippingAddress: {
        name: order.shippingAddress.fullName,
        line1: order.shippingAddress.street,
        line2: order.shippingAddress.apartment,
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        postalCode: order.shippingAddress.postalCode,
        country: order.shippingAddress.country,
        phone: order.shippingAddress.phone,
      },
      requestedService,
      status: 'pending',
      carrier: carrier.toUpperCase(),
      createdAt: new Date().toISOString(),
    };

    const inventoryByWh: Record<string, Record<string, number>> = {
      'wh-east': {},
      'wh-west': {},
      'wh-central': {},
    };
    for (const line of fulfillmentOrder.items) {
      inventoryByWh['wh-west'][line.productId] = 100;
      inventoryByWh['wh-east'][line.productId] = 100;
      inventoryByWh['wh-central'][line.productId] = 100;
    }

    fulfillmentOrder.warehouseId = selectWarehouse(fulfillmentOrder, inventoryByWh) || 'wh-west';
    this.shipments.set(order.id, fulfillmentOrder);
    return fulfillmentOrder;
  }

  public static advanceShipment(orderId: string, nextStatus: FulfillmentStatus): FulfillmentOrder {
    const shipment = this.shipments.get(orderId) || this.createShipmentForOrder(orderId);
    let updated: FulfillmentOrder;
    try {
      updated = advanceFulfillmentStatus(shipment, nextStatus);
    } catch (err) {
      throw new ValidationError(err instanceof Error ? err.message : 'Invalid fulfillment transition');
    }

    this.shipments.set(orderId, updated);

    const orderStatusMap: Partial<Record<FulfillmentStatus, OrderStatus>> = {
      shipped: 'shipped',
      in_transit: 'out_for_delivery',
      delivered: 'delivered',
      cancelled: 'cancelled',
    };
    const mappedOrderStatus = orderStatusMap[nextStatus];
    if (mappedOrderStatus) {
      db.updateOrderStatus(orderId, mappedOrderStatus, updated.trackingNumber, updated.carrier);
    }

    return updated;
  }

  public static getPackSlip(orderId: string): string {
    const shipment = this.shipments.get(orderId) || this.createShipmentForOrder(orderId);
    return packSlipSummary(shipment);
  }

  public static getDeliverySla(orderId: string) {
    const shipment = this.shipments.get(orderId);
    if (!shipment || !shipment.shippedAt) {
      throw new ValidationError('Order has not been shipped yet.');
    }
    return estimateDeliverySLA(shipment.shippedAt, shipment.requestedService);
  }

  public static listShipments(): FulfillmentOrder[] {
    return Array.from(this.shipments.values());
  }
}
