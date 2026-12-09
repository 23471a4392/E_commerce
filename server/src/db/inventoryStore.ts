import {
  InventoryItem,
  PurchaseOrder,
  StockMovementLog,
  Warehouse,
} from '../../../shared/types/inventory';

const DEFAULT_WAREHOUSES: Warehouse[] = [
  {
    id: 'wh-us-west',
    name: 'San Francisco Fulfillment Hub',
    code: 'SFO-01',
    address: { street: '450 Harbor Logistics Pkwy', city: 'San Francisco', state: 'CA', postalCode: '94107', country: 'US' },
    contactPhone: '+1-415-555-0101',
    contactEmail: 'sfo-ops@oppenheimer.store',
    isPrimary: true,
    active: true,
  },
  {
    id: 'wh-us-east',
    name: 'Newark East Distribution Center',
    code: 'EWR-02',
    address: { street: '800 Portway Blvd', city: 'Newark', state: 'NJ', postalCode: '07114', country: 'US' },
    contactPhone: '+1-973-555-0142',
    contactEmail: 'ewr-ops@oppenheimer.store',
    isPrimary: false,
    active: true,
  },
  {
    id: 'wh-us-central',
    name: 'Dallas Central Hub',
    code: 'DFW-03',
    address: { street: '1200 Freight Way', city: 'Dallas', state: 'TX', postalCode: '75201', country: 'US' },
    contactPhone: '+1-214-555-0199',
    contactEmail: 'dfw-ops@oppenheimer.store',
    isPrimary: false,
    active: true,
  },
];

export class InventoryStore {
  public warehouses: Map<string, Warehouse> = new Map();
  public items: Map<string, InventoryItem> = new Map();
  public movements: StockMovementLog[] = [];
  public purchaseOrders: Map<string, PurchaseOrder> = new Map();

  constructor() {
    this.seedDefaults();
  }

  public reset(): void {
    this.warehouses.clear();
    this.items.clear();
    this.movements = [];
    this.purchaseOrders.clear();
    this.seedDefaults();
  }

  private seedDefaults(): void {
    for (const wh of DEFAULT_WAREHOUSES) {
      this.warehouses.set(wh.id, wh);
    }
  }

  public getWarehouses(): Warehouse[] {
    return Array.from(this.warehouses.values());
  }

  public getWarehouseById(id: string): Warehouse | undefined {
    return this.warehouses.get(id);
  }

  public upsertItem(item: InventoryItem): InventoryItem {
    const normalized: InventoryItem = {
      ...item,
      quantityAvailable: Math.max(0, item.quantityOnHand - item.quantityReserved),
    };
    this.items.set(normalized.id, normalized);
    return normalized;
  }

  public getItem(id: string): InventoryItem | undefined {
    return this.items.get(id);
  }

  public getItemBySkuAndWarehouse(sku: string, warehouseId: string): InventoryItem | undefined {
    return Array.from(this.items.values()).find(
      (i) => i.sku === sku && i.warehouseId === warehouseId
    );
  }

  public getAllItems(): InventoryItem[] {
    return Array.from(this.items.values());
  }

  public appendMovement(log: StockMovementLog): StockMovementLog {
    this.movements.push(log);
    return log;
  }

  public getMovements(productId?: string): StockMovementLog[] {
    const list = productId
      ? this.movements.filter((m) => m.productId === productId)
      : this.movements;
    return [...list].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  public savePurchaseOrder(po: PurchaseOrder): PurchaseOrder {
    this.purchaseOrders.set(po.id, po);
    return po;
  }

  public getPurchaseOrderById(id: string): PurchaseOrder | undefined {
    return this.purchaseOrders.get(id);
  }

  public getAllPurchaseOrders(): PurchaseOrder[] {
    return Array.from(this.purchaseOrders.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
}

export const inventoryStore = new InventoryStore();
