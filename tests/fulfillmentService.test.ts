import { describe, it, expect, beforeEach } from 'vitest';
import { EnterpriseFulfillmentService } from '../server/src/services/fulfillmentService';
import { db } from '../server/src/db/database';
import { ValidationError } from '../shared/errors/AppError';

describe('EnterpriseFulfillmentService', () => {
  beforeEach(() => {
    db.reset();
    EnterpriseFulfillmentService.reset();
    db.createOrder({
      id: 'ord-1',
      orderNumber: 'OPP-555111',
      userId: 'u-1',
      customerName: 'Alex Mercer',
      customerEmail: 'alex@example.com',
      items: [
        { id: 'oi-1', productId: 'p-1', productTitle: 'Headphones', productImage: '', unitPrice: 200, quantity: 1, totalPrice: 200 },
      ],
      shippingAddress: {
        fullName: 'Alex Mercer', email: 'alex@example.com', phone: '555',
        street: '742 Evergreen Terrace', city: 'SF', state: 'CA', postalCode: '94107', country: 'US',
      },
      shippingMethod: 'express',
      paymentDetails: { method: 'paypal', transactionId: 'tx_1', status: 'paid' },
      subtotal: 200, discountAmount: 0, shippingFee: 0, taxAmount: 16, totalAmount: 216,
      status: 'processing', createdAt: '', updatedAt: '',
    });
  });

  it('quotes carrier rates, generates pack slips, and advances shipment statuses', () => {
    const rates = EnterpriseFulfillmentService.quoteCarrierRates(32, 'express', 'CA');
    expect(rates.length).toBeGreaterThan(0);
    expect(rates[0].rate).toBeGreaterThan(0);

    const shipment = EnterpriseFulfillmentService.createShipmentForOrder('ord-1', 'express', 'UPS');
    expect(shipment.warehouseId).toBeTruthy();

    const slip = EnterpriseFulfillmentService.getPackSlip('ord-1');
    expect(slip).toContain('OPP-555111');

    EnterpriseFulfillmentService.advanceShipment('ord-1', 'allocated');
    EnterpriseFulfillmentService.advanceShipment('ord-1', 'picking');
    EnterpriseFulfillmentService.advanceShipment('ord-1', 'packed');
    const shipped = EnterpriseFulfillmentService.advanceShipment('ord-1', 'shipped');
    expect(shipped.trackingNumber).toBeTruthy();
    expect(db.getOrderById('ord-1')?.status).toBe('shipped');

    const sla = EnterpriseFulfillmentService.getDeliverySla('ord-1');
    expect(sla.hoursRemaining).toBeGreaterThan(0);

    expect(() => EnterpriseFulfillmentService.advanceShipment('ord-1', 'pending')).toThrow(ValidationError);
  });
});
