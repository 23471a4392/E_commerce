import { Request, Response } from 'express';
import { EnterpriseFulfillmentService } from '../services/fulfillmentService';
import { FulfillmentStatus } from '../../../shared/utils/fulfillmentEngine';

export async function quoteShippingRates(req: Request, res: Response): Promise<void> {
  const { totalWeightOz, service, destinationState } = req.body || {};
  const rates = EnterpriseFulfillmentService.quoteCarrierRates(
    Number(totalWeightOz ?? 16),
    service || 'standard',
    destinationState
  );
  res.json({ success: true, data: rates });
}

export async function listShipments(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: EnterpriseFulfillmentService.listShipments() });
}

export async function allocateOrderShipment(req: Request, res: Response): Promise<void> {
  const { service, carrier } = req.body || {};
  const shipment = EnterpriseFulfillmentService.createShipmentForOrder(
    String(req.params.id),
    service || 'standard',
    carrier || 'FEDEX'
  );
  res.status(201).json({ success: true, data: shipment });
}

export async function advanceOrderShipment(req: Request, res: Response): Promise<void> {
  const { status } = req.body || {};
  const shipment = EnterpriseFulfillmentService.advanceShipment(
    String(req.params.id),
    status as FulfillmentStatus
  );
  res.json({ success: true, data: shipment });
}

export async function getOrderPackSlip(req: Request, res: Response): Promise<void> {
  const slip = EnterpriseFulfillmentService.getPackSlip(String(req.params.id));
  res.json({ success: true, data: { orderId: req.params.id, packSlip: slip } });
}

export async function getOrderDeliverySla(req: Request, res: Response): Promise<void> {
  const sla = EnterpriseFulfillmentService.getDeliverySla(String(req.params.id));
  res.json({ success: true, data: sla });
}
