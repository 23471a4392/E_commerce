import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Building2, Minus, Plus, Warehouse as WarehouseIcon } from 'lucide-react';
import type { InventoryItem, Warehouse } from '../../../../shared/types';
import { useToast } from '../../context';
import { enterpriseService } from '../../services';
import { Badge, Button, Skeleton } from '../ui';

export function InventoryManager(): React.ReactElement {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const { success, error } = useToast();

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const [whList, invList] = await Promise.all([
        enterpriseService.listWarehouses(),
        enterpriseService.listInventoryItems(),
      ]);
      setWarehouses(whList);
      setItems(invList);
    } catch (err) {
      error('Inventory load failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedWarehouse !== 'all' && item.warehouseId !== selectedWarehouse) {
        return false;
      }
      if (lowStockOnly && item.quantityAvailable > item.reorderPoint) {
        return false;
      }
      return true;
    });
  }, [items, selectedWarehouse, lowStockOnly]);

  const lowStockCount = useMemo(
    () => items.filter((i) => i.quantityAvailable <= i.reorderPoint).length,
    [items]
  );

  const handleQuickAdjust = async (item: InventoryItem, delta: number) => {
    setAdjustingId(item.id);
    try {
      const updated = await enterpriseService.adjustInventory(
        item.id,
        delta,
        delta > 0 ? 'Admin restock increment' : 'Admin manual shrink adjustment'
      );
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      success('Inventory adjusted', `${item.sku}: available ${updated.quantityAvailable}`);
    } catch (err) {
      error('Adjustment failed', err instanceof Error ? err.message : 'Cannot update stock.');
    } finally {
      setAdjustingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {warehouses.map((wh) => (
          <div
            key={wh.id}
            className="rounded-2xl border border-gray-200 bg-white p-4 space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-900">
                <Building2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {wh.name}
              </span>
              <Badge variant={wh.active ? 'success' : 'neutral'}>{wh.code}</Badge>
            </div>
            <p className="text-xs text-gray-500">
              {wh.address.city}, {wh.address.state} · {wh.contactEmail}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <WarehouseIcon className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold text-gray-900">Warehouse Stock Levels</h2>
              <p className="text-xs text-gray-500">
                Real-time on-hand, reserved, and reorder alert quantities.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by warehouse"
              value={selectedWarehouse}
              onChange={(e) => setSelectedWarehouse(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium"
            >
              <option value="all">All Warehouses</option>
              {warehouses.map((wh) => (
                <option key={wh.id} value={wh.id}>
                  {wh.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLowStockOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                lowStockOnly
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              Low Stock ({lowStockCount})
            </button>
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 px-3">Warehouse</th>
                  <th className="py-2 px-3">On Hand</th>
                  <th className="py-2 px-3">Reserved</th>
                  <th className="py-2 px-3">Available</th>
                  <th className="py-2 pl-3 text-right">Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visibleItems.map((item) => {
                  const low = item.quantityAvailable <= item.reorderPoint;
                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs font-bold text-gray-900">
                        {item.sku}
                      </td>
                      <td className="py-2.5 px-3 text-gray-600">{item.warehouseName}</td>
                      <td className="py-2.5 px-3">{item.quantityOnHand}</td>
                      <td className="py-2.5 px-3 text-gray-500">{item.quantityReserved}</td>
                      <td className="py-2.5 px-3">
                        <Badge variant={low ? 'danger' : 'success'}>
                          {item.quantityAvailable}
                        </Badge>
                      </td>
                      <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={adjustingId === item.id || item.quantityAvailable <= 0}
                          onClick={() => handleQuickAdjust(item, -5)}
                          aria-label={`Decrement ${item.sku} by 5`}
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />5
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={adjustingId === item.id}
                          onClick={() => handleQuickAdjust(item, 10)}
                          aria-label={`Restock ${item.sku} by 10`}
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          10
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
