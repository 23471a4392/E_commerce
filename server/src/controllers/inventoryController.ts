import { Response } from 'express';
import { EnterpriseInventoryService } from '../services/inventoryService';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getWarehouses(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ success: true, data: EnterpriseInventoryService.getWarehouses() });
}

export async function getInventory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const warehouseId = typeof req.query.warehouseId === 'string' ? req.query.warehouseId : undefined;
  res.json({ success: true, data: EnterpriseInventoryService.getInventoryItems(warehouseId) });
}

export async function getLowStock(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ success: true, data: EnterpriseInventoryService.getLowStockItems() });
}

export async function adjustInventory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { quantityChange, type, notes } = req.body || {};
  const updated = EnterpriseInventoryService.adjustStock({
    inventoryItemId: String(req.params.id),
    quantityChange: Number(quantityChange),
    type: type || 'manual_adjustment',
    notes,
    performedByUserId: req.user?.id || 'admin',
  });
  res.json({ success: true, data: updated });
}

export async function transferInventory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { sku, fromWarehouseId, toWarehouseId, quantity } = req.body || {};
  const result = EnterpriseInventoryService.transferStock({
    sku,
    fromWarehouseId,
    toWarehouseId,
    quantity: Number(quantity),
    performedByUserId: req.user?.id || 'admin',
  });
  res.json({ success: true, data: result });
}

export async function getMovements(req: AuthenticatedRequest, res: Response): Promise<void> {
  const productId = typeof req.query.productId === 'string' ? req.query.productId : undefined;
  res.json({ success: true, data: EnterpriseInventoryService.getMovements(productId) });
}

export async function listPurchaseOrders(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ success: true, data: EnterpriseInventoryService.getPurchaseOrders() });
}

export async function createPurchaseOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const po = EnterpriseInventoryService.createPurchaseOrder({
    ...(req.body || {}),
    createdById: req.user?.id || 'admin',
  });
  res.status(201).json({ success: true, data: po });
}

export async function receivePurchaseOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const po = EnterpriseInventoryService.receivePurchaseOrder(
    String(req.params.id),
    req.user?.id || 'admin'
  );
  res.json({ success: true, data: po });
}
