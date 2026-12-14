import { describe, expect, it } from 'vitest';
import { InventoryService } from '../shared/utils/inventoryEngine';

describe('InventoryService (shared/utils/inventoryEngine)', () => {
  it('initializes warehouses, sets stock, and computes total available across warehouses', () => {
    const svc = new InventoryService();
    const warehouses = svc.getWarehouses();
    expect(warehouses.length).toBeGreaterThan(0);

    const whA = warehouses[0].id;
    const whB = warehouses[1]?.id ?? whA;

    svc.setStock({
      productId: 'prod-100',
      sku: 'SKU-100',
      warehouseId: whA,
      quantityOnHand: 30,
      quantityReserved: 5,
      quantityAvailable: 25,
      reorderPoint: 10,
      reorderQuantity: 25,
      lastRestockedAt: new Date().toISOString(),
    });

    if (whB !== whA) {
      svc.setStock({
        productId: 'prod-100',
        sku: 'SKU-100',
        warehouseId: whB,
        quantityOnHand: 15,
        quantityReserved: 0,
        quantityAvailable: 15,
        reorderPoint: 5,
        reorderQuantity: 20,
        lastRestockedAt: new Date().toISOString(),
      });
      expect(svc.getTotalAvailable('prod-100')).toBe(40);
    } else {
      expect(svc.getTotalAvailable('prod-100')).toBe(25);
    }

    expect(svc.getStockKey('prod-100', whA)).toContain('prod-100');
    expect(svc.getStock('prod-100', whA)?.quantityOnHand).toBe(30);
  });

  it('adjusts stock with audit movements and supports batch updates', () => {
    const svc = new InventoryService();
    const whId = svc.getWarehouses()[0].id;

    svc.setStock({
      productId: 'prod-adj',
      sku: 'SKU-ADJ',
      warehouseId: whId,
      quantityOnHand: 20,
      quantityReserved: 0,
      quantityAvailable: 20,
      reorderPoint: 8,
      reorderQuantity: 20,
      lastRestockedAt: new Date().toISOString(),
    });

    const adjusted = svc.adjustStock('prod-adj', whId, -14, 'sale', 'system');
    expect(adjusted?.quantityOnHand).toBe(6);
    expect(adjusted?.quantityAvailable).toBe(6);
    expect(svc.needsReorder('prod-adj', whId)).toBe(true);
    expect(svc.getLowStockItems().some((s) => s.productId === 'prod-adj')).toBe(true);

    const updatedCount = svc.batchUpdateStock([
      { productId: 'prod-adj', warehouseId: whId, quantityOnHand: 26 },
    ]);
    expect(updatedCount).toBe(1);
    expect(svc.getStock('prod-adj', whId)?.quantityOnHand).toBe(26);
    expect(svc.needsReorder('prod-adj', whId)).toBe(false);
    expect(svc.getMovements('prod-adj').length).toBeGreaterThanOrEqual(1);
  });

  it('reserves, consumes, releases, and expires reservations accurately', () => {
    const svc = new InventoryService();
    const whId = svc.getWarehouses()[0].id;

    svc.setStock({
      productId: 'prod-res',
      sku: 'SKU-RES',
      warehouseId: whId,
      quantityOnHand: 10,
      quantityReserved: 0,
      quantityAvailable: 10,
      reorderPoint: 2,
      reorderQuantity: 10,
      lastRestockedAt: new Date().toISOString(),
    });

    const res1 = svc.reserveStock('prod-res', 4, whId, 'ord-1', 'sess-1', 15);
    expect(res1).not.toBeNull();
    expect(svc.getStock('prod-res', whId)?.quantityAvailable).toBe(6);

    const consumed = svc.consumeReservation(res1!.id);
    expect(consumed).toBe(true);
    expect(svc.getStock('prod-res', whId)?.quantityOnHand).toBe(6);
    expect(svc.getStock('prod-res', whId)?.quantityReserved).toBe(0);

    const res2 = svc.reserveStock('prod-res', 3, whId, 'ord-2', 'sess-2', 15);
    expect(res2).not.toBeNull();
    expect(svc.releaseReservation(res2!.id)).toBe(true);
    expect(svc.getStock('prod-res', whId)?.quantityAvailable).toBe(6);

    const resExpired = svc.reserveStock('prod-res', 2, whId, 'ord-3', 'sess-3', -1);
    expect(resExpired).not.toBeNull();
    const expiredCount = svc.expireOldReservations();
    expect(expiredCount).toBe(1);
    expect(svc.getStock('prod-res', whId)?.quantityAvailable).toBe(6);

    expect(svc.reserveStock('prod-res', 99, whId)).toBeNull();
  });
});
