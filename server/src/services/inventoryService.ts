import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database';
import { inventoryStore } from '../db/inventoryStore';
import {
  InventoryItem,
  PurchaseOrder,
  StockMovementLog,
  StockMovementType,
  Warehouse,
} from '../../../shared/types/inventory';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class EnterpriseInventoryService {
  public static syncFromCatalog(warehouseId: string = 'wh-us-west'): InventoryItem[] {
    const wh = inventoryStore.getWarehouseById(warehouseId) || inventoryStore.getWarehouses()[0];
    if (!wh) throw new NotFoundError('Warehouse', warehouseId);

    const synced: InventoryItem[] = [];
    for (const prod of db.getAllProducts()) {
      const sku = prod.variants[0]?.sku || `SKU-${prod.id.toUpperCase()}`;
      const existing = inventoryStore.getItemBySkuAndWarehouse(sku, wh.id);
      if (existing) {
        synced.push(existing);
        continue;
      }
      const item = inventoryStore.upsertItem({
        id: `inv-${prod.id}-${wh.code}`,
        productId: prod.id,
        sku,
        warehouseId: wh.id,
        warehouseName: wh.name,
        quantityOnHand: prod.stockQuantity,
        quantityReserved: 0,
        quantityAvailable: prod.stockQuantity,
        reorderPoint: prod.lowStockAlert ?? 10,
        reorderQuantity: 40,
        binLocation: `A-${(synced.length % 20) + 1}`,
        lastCountedAt: new Date().toISOString(),
      });
      synced.push(item);
    }
    return synced;
  }

  public static getWarehouses(): Warehouse[] {
    return inventoryStore.getWarehouses();
  }

  public static getInventoryItems(warehouseId?: string): InventoryItem[] {
    if (inventoryStore.getAllItems().length === 0 && db.products.size > 0) {
      this.syncFromCatalog();
    }
    const items = inventoryStore.getAllItems();
    return warehouseId ? items.filter((i) => i.warehouseId === warehouseId) : items;
  }

  public static getLowStockItems(): InventoryItem[] {
    return this.getInventoryItems().filter((i) => i.quantityAvailable <= i.reorderPoint);
  }

  public static adjustStock(params: {
    inventoryItemId: string;
    quantityChange: number;
    type: StockMovementType;
    performedByUserId: string;
    notes?: string;
    referenceId?: string;
  }): InventoryItem {
    const item = inventoryStore.getItem(params.inventoryItemId);
    if (!item) throw new NotFoundError('InventoryItem', params.inventoryItemId);

    const nextOnHand = item.quantityOnHand + params.quantityChange;
    if (nextOnHand < item.quantityReserved) {
      throw new ValidationError('Cannot reduce quantityOnHand below quantityReserved.');
    }

    const updated = inventoryStore.upsertItem({
      ...item,
      quantityOnHand: nextOnHand,
      lastCountedAt: new Date().toISOString(),
    });

    inventoryStore.appendMovement({
      id: `mov-${uuidv4().slice(0, 8)}`,
      inventoryItemId: updated.id,
      productId: updated.productId,
      sku: updated.sku,
      warehouseId: updated.warehouseId,
      type: params.type,
      quantityChange: params.quantityChange,
      quantityAfter: updated.quantityOnHand,
      referenceId: params.referenceId,
      notes: params.notes,
      performedByUserId: params.performedByUserId,
      timestamp: new Date().toISOString(),
    });

    // Keep product catalog stock synchronized with total across warehouses
    const totalAvailable = inventoryStore
      .getAllItems()
      .filter((i) => i.productId === updated.productId)
      .reduce((sum, i) => sum + i.quantityAvailable, 0);
    db.updateProduct(updated.productId, {
      stockQuantity: totalAvailable,
      inStock: totalAvailable > 0,
    });

    return updated;
  }

  public static transferStock(params: {
    sku: string;
    fromWarehouseId: string;
    toWarehouseId: string;
    quantity: number;
    performedByUserId: string;
  }): { from: InventoryItem; to: InventoryItem } {
    if (params.quantity <= 0) throw new ValidationError('Transfer quantity must be positive.');
    if (params.fromWarehouseId === params.toWarehouseId) {
      throw new ValidationError('Source and destination warehouses must differ.');
    }

    const source = inventoryStore.getItemBySkuAndWarehouse(params.sku, params.fromWarehouseId);
    if (!source) throw new NotFoundError('Source inventory SKU', params.sku);
    if (source.quantityAvailable < params.quantity) {
      throw new ValidationError(`Insufficient available stock (${source.quantityAvailable}) for transfer.`);
    }

    const destWh = inventoryStore.getWarehouseById(params.toWarehouseId);
    if (!destWh) throw new NotFoundError('Warehouse', params.toWarehouseId);

    let dest = inventoryStore.getItemBySkuAndWarehouse(params.sku, params.toWarehouseId);
    if (!dest) {
      dest = inventoryStore.upsertItem({
        id: `inv-${source.productId}-${destWh.code}`,
        productId: source.productId,
        sku: source.sku,
        warehouseId: destWh.id,
        warehouseName: destWh.name,
        quantityOnHand: 0,
        quantityReserved: 0,
        quantityAvailable: 0,
        reorderPoint: source.reorderPoint,
        reorderQuantity: source.reorderQuantity,
      });
    }

    const fromUpdated = this.adjustStock({
      inventoryItemId: source.id,
      quantityChange: -params.quantity,
      type: 'transfer',
      performedByUserId: params.performedByUserId,
      notes: `Transfer to ${destWh.code}`,
    });

    const toUpdated = this.adjustStock({
      inventoryItemId: dest.id,
      quantityChange: params.quantity,
      type: 'transfer',
      performedByUserId: params.performedByUserId,
      notes: `Transfer from ${source.warehouseName}`,
    });

    return { from: fromUpdated, to: toUpdated };
  }

  public static getMovements(productId?: string): StockMovementLog[] {
    return inventoryStore.getMovements(productId);
  }

  public static createPurchaseOrder(input: {
    supplierId: string;
    supplierName: string;
    warehouseId: string;
    items: { productId: string; sku: string; quantityOrdered: number; unitCost: number }[];
    createdById: string;
  }): PurchaseOrder {
    const wh = inventoryStore.getWarehouseById(input.warehouseId);
    if (!wh) throw new NotFoundError('Warehouse', input.warehouseId);
    if (!input.items?.length) throw new ValidationError('Purchase order must contain at least one item.');

    const lineItems = input.items.map((item) => ({
      ...item,
      quantityReceived: 0,
      totalCost: parseFloat((item.quantityOrdered * item.unitCost).toFixed(2)),
    }));
    const subtotal = parseFloat(lineItems.reduce((s, i) => s + i.totalCost, 0).toFixed(2));
    const taxAmount = parseFloat((subtotal * 0.08).toFixed(2));
    const shippingFee = 25;
    const now = new Date().toISOString();

    const po: PurchaseOrder = {
      id: `po-${uuidv4().slice(0, 8)}`,
      poNumber: `PO-${Math.floor(10000 + Math.random() * 90000)}`,
      supplierId: input.supplierId || 'sup-1',
      supplierName: input.supplierName || 'Global Direct Supply',
      warehouseId: wh.id,
      warehouseName: wh.name,
      items: lineItems,
      subtotal,
      taxAmount,
      shippingFee,
      totalCost: parseFloat((subtotal + taxAmount + shippingFee).toFixed(2)),
      status: 'ordered',
      expectedDeliveryDate: new Date(Date.now() + 86400000 * 5).toISOString(),
      createdById: input.createdById,
      createdAt: now,
      updatedAt: now,
    };

    return inventoryStore.savePurchaseOrder(po);
  }

  public static receivePurchaseOrder(poId: string, performedByUserId: string): PurchaseOrder {
    const po = inventoryStore.getPurchaseOrderById(poId);
    if (!po) throw new NotFoundError('PurchaseOrder', poId);
    if (po.status === 'completed' || po.status === 'cancelled') {
      throw new ValidationError(`PurchaseOrder '${po.poNumber}' is already ${po.status}.`);
    }

    for (const line of po.items) {
      const remaining = line.quantityOrdered - line.quantityReceived;
      if (remaining <= 0) continue;
      let invItem = inventoryStore.getItemBySkuAndWarehouse(line.sku, po.warehouseId);
      if (!invItem) {
        invItem = inventoryStore.upsertItem({
          id: `inv-${line.productId}-${po.warehouseId}`,
          productId: line.productId,
          sku: line.sku,
          warehouseId: po.warehouseId,
          warehouseName: po.warehouseName,
          quantityOnHand: 0,
          quantityReserved: 0,
          quantityAvailable: 0,
          reorderPoint: 10,
          reorderQuantity: 50,
        });
      }
      this.adjustStock({
        inventoryItemId: invItem.id,
        quantityChange: remaining,
        type: 'purchase_receipt',
        referenceId: po.id,
        performedByUserId,
        notes: `Received ${po.poNumber}`,
      });
      line.quantityReceived = line.quantityOrdered;
    }

    po.status = 'completed';
    po.updatedAt = new Date().toISOString();
    return inventoryStore.savePurchaseOrder(po);
  }

  public static getPurchaseOrders(): PurchaseOrder[] {
    return inventoryStore.getAllPurchaseOrders();
  }
}
