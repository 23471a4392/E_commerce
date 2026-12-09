import { describe, it, expect, beforeEach } from 'vitest';
import { InventoryStore } from '../server/src/db/inventoryStore';

describe('InventoryStore DAL', () => {
  let store: InventoryStore;

  beforeEach(() => {
    store = new InventoryStore();
  });

  it('initializes default warehouses and computes quantityAvailable cleanly', () => {
    expect(store.getWarehouses()).toHaveLength(3);

    const item = store.upsertItem({
      id: 'inv-1',
      productId: 'prod-1',
      sku: 'QP-ANC-BLK',
      warehouseId: 'wh-us-west',
      warehouseName: 'San Francisco Fulfillment Hub',
      quantityOnHand: 40,
      quantityReserved: 12,
      quantityAvailable: 0,
      reorderPoint: 10,
      reorderQuantity: 50,
    });

    expect(item.quantityAvailable).toBe(28);
    expect(store.getItemBySkuAndWarehouse('QP-ANC-BLK', 'wh-us-west')?.id).toBe('inv-1');
  });

  it('records stock movement logs and purchase orders in reverse-chronological order', () => {
    store.appendMovement({
      id: 'm1', inventoryItemId: 'inv-1', productId: 'prod-1', sku: 'SKU1', warehouseId: 'wh-us-west',
      type: 'purchase_receipt', quantityChange: 20, quantityAfter: 20, performedByUserId: 'admin',
      timestamp: '2026-08-01T10:00:00Z',
    });
    store.appendMovement({
      id: 'm2', inventoryItemId: 'inv-1', productId: 'prod-1', sku: 'SKU1', warehouseId: 'wh-us-west',
      type: 'order_fulfillment', quantityChange: -2, quantityAfter: 18, performedByUserId: 'system',
      timestamp: '2026-08-02T10:00:00Z',
    });

    const logs = store.getMovements('prod-1');
    expect(logs).toHaveLength(2);
    expect(logs[0].id).toBe('m2');
  });
});
