import { describe, it, expect, beforeEach } from 'vitest';
import { EnterpriseInventoryService } from '../server/src/services/inventoryService';
import { db } from '../server/src/db/database';
import { inventoryStore } from '../server/src/db/inventoryStore';

describe('EnterpriseInventoryService', () => {
  beforeEach(() => {
    db.reset();
    inventoryStore.reset();
    db.createProduct({
      id: 'prod-1',
      slug: 'headphones',
      title: 'Studio Headphones',
      description: 'ANC',
      basePrice: 299,
      categoryId: 'cat-1',
      categoryName: 'Electronics',
      brandId: 'b-1',
      brandName: 'Apex',
      images: [],
      thumbnail: '',
      rating: 4.8,
      reviewCount: 5,
      inStock: true,
      stockQuantity: 20,
      tags: [],
      variants: [{ id: 'v1', sku: 'QP-ANC-BLK', name: 'Black', price: 299, stock: 20, attributes: {} }],
      attributes: [],
      createdAt: '',
      updatedAt: '',
    });
  });

  it('syncs catalog stock, transfers across warehouses, and receives purchase orders', () => {
    const items = EnterpriseInventoryService.getInventoryItems();
    expect(items).toHaveLength(1);
    expect(items[0].quantityAvailable).toBe(20);

    const transfer = EnterpriseInventoryService.transferStock({
      sku: 'QP-ANC-BLK',
      fromWarehouseId: 'wh-us-west',
      toWarehouseId: 'wh-us-east',
      quantity: 8,
      performedByUserId: 'usr-admin-1',
    });
    expect(transfer.from.quantityAvailable).toBe(12);
    expect(transfer.to.quantityAvailable).toBe(8);

    const po = EnterpriseInventoryService.createPurchaseOrder({
      supplierId: 'sup-apex',
      supplierName: 'Apex Manufacturing',
      warehouseId: 'wh-us-west',
      items: [{ productId: 'prod-1', sku: 'QP-ANC-BLK', quantityOrdered: 15, unitCost: 140 }],
      createdById: 'usr-admin-1',
    });
    expect(po.status).toBe('ordered');

    const completed = EnterpriseInventoryService.receivePurchaseOrder(po.id, 'usr-admin-1');
    expect(completed.status).toBe('completed');
    expect(db.getProductById('prod-1')?.stockQuantity).toBe(35);
    expect(EnterpriseInventoryService.getMovements('prod-1').length).toBeGreaterThanOrEqual(3);
  });
});
