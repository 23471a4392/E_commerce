import { describe, expect, it } from 'vitest';
import {
  advanceFulfillmentStatus,
  calculateShippingRates,
  estimateDeliverySLA,
  generateTrackingNumber,
  packSlipSummary,
  selectWarehouse,
  type FulfillmentOrder,
} from '../shared/utils/fulfillmentEngine';

const makeFulfillmentOrder = (overrides: Partial<FulfillmentOrder> = {}): FulfillmentOrder => ({
  orderId: 'ord-1',
  orderNumber: 'ORD-1001',
  customerId: 'usr-1',
  items: [
    {
      productId: 'prod-1',
      sku: 'SKU-LAMP',
      title: 'Desk Lamp',
      quantity: 2,
      quantityFulfilled: 0,
      weightOz: 16,
    },
  ],
  shippingAddress: {
    name: 'Alice Buyer',
    line1: '100 Market St',
    city: 'San Francisco',
    state: 'CA',
    postalCode: '94105',
    country: 'US',
    phone: '415-555-0100',
  },
  requestedService: 'standard',
  status: 'pending',
  carrier: 'UPS',
  createdAt: '2026-01-10T10:00:00.000Z',
  ...overrides,
});

describe('fulfillmentEngine (shared/utils/fulfillmentEngine)', () => {
  it('calculates sorted carrier rates, applies remote zone surcharge, and generates carrier tracking IDs', () => {
    const standard = calculateShippingRates(32, 'standard', 'CA');
    const remote = calculateShippingRates(32, 'standard', 'HI');
    const overnight = calculateShippingRates(32, 'overnight', 'CA');

    expect(standard.length).toBeGreaterThan(1);
    expect(standard[0].rate).toBeLessThanOrEqual(standard[1].rate);
    expect(remote[0].rate).toBeGreaterThan(standard[0].rate);
    expect(overnight[0].estimatedDays).toBe(1);

    expect(generateTrackingNumber('UPS')).toMatch(/^1Z/);
    expect(generateTrackingNumber('FedEx')).toMatch(/^7/);
    expect(generateTrackingNumber('USPS')).toMatch(/^94/);
  });

  it('selects lowest-utilization eligible warehouse and returns null when none has stock', () => {
    const order = makeFulfillmentOrder();
    const warehouse = selectWarehouse(order, {
      'wh-east': { 'prod-1': 5 },
      'wh-west': { 'prod-1': 5 },
    });
    expect(warehouse).toBe('wh-west');

    const overnightOrder = makeFulfillmentOrder({ requestedService: 'overnight' });
    const overnightWh = selectWarehouse(overnightOrder, {
      'wh-central': { 'prod-1': 10 },
    });
    expect(overnightWh).toBeNull();
  });

  it('enforces valid fulfillment state transitions, estimates SLA, and formats packing slip', () => {
    let order = makeFulfillmentOrder({ status: 'pending', carrier: 'UPS' });
    order = advanceFulfillmentStatus(order, 'allocated');
    order = advanceFulfillmentStatus(order, 'picking');
    order = advanceFulfillmentStatus(order, 'packed');
    order = advanceFulfillmentStatus(order, 'shipped');

    expect(order.status).toBe('shipped');
    expect(order.shippedAt).toBeTruthy();
    expect(order.trackingNumber).toMatch(/^1Z/);

    expect(() => advanceFulfillmentStatus(order, 'allocated')).toThrow();

    const sla = estimateDeliverySLA('2026-01-10T10:00:00.000Z', 'express');
    expect(sla).toBeTruthy();

    const slip = packSlipSummary(order);
    expect(slip).toContain('ORD-1001');
  });
});
