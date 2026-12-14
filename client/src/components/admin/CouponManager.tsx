import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Tag, Trash2 } from 'lucide-react';
import type { DiscountCoupon } from '../../../../shared/types';
import { useToast } from '../../context';
import { enterpriseService } from '../../services';
import { Badge, Button, Modal, Skeleton } from '../ui';

export function CouponManager(): React.ReactElement {
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('15');
  const [minOrderAmount, setMinOrderAmount] = useState('50');
  const [saving, setSaving] = useState(false);

  const { success, error } = useToast();

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const list = await enterpriseService.listCoupons();
      setCoupons(list as unknown as DiscountCoupon[]);
    } catch (err) {
      error('Coupon load failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = code.trim().toUpperCase();
    const val = Number(discountValue);
    if (!cleanedCode || !Number.isFinite(val) || val <= 0) {
      error('Invalid coupon', 'Enter a valid promo code and positive discount amount.');
      return;
    }

    setSaving(true);
    try {
      const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
      const created = (await enterpriseService.createCoupon({
        code: cleanedCode,
        description: description.trim() || `${cleanedCode} promotion`,
        discountType,
        discountValue: val,
        minOrderAmount: Number(minOrderAmount) || 0,
        expiresAt,
      })) as unknown as DiscountCoupon;

      setCoupons((prev) => [created, ...prev]);
      setCode('');
      setDescription('');
      setModalOpen(false);
      success('Coupon created', `Code ${created.code} is now active.`);
    } catch (err) {
      error('Create failed', err instanceof Error ? err.message : 'Unable to create coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (targetCode: string) => {
    try {
      await enterpriseService.deleteCoupon(targetCode);
      setCoupons((prev) => prev.filter((c) => c.code !== targetCode));
      success('Coupon deleted', targetCode);
    } catch (err) {
      error('Delete failed', err instanceof Error ? err.message : 'Try again.');
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Tag className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold text-gray-900">Promotional Coupons</h2>
            <p className="text-xs text-gray-500">
              Manage percentage and fixed-dollar discount codes.
            </p>
          </div>
        </div>

        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New Coupon
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
              <tr>
                <th className="py-2 pr-4">Code</th>
                <th className="py-2 px-3">Discount</th>
                <th className="py-2 px-3">Min Spend</th>
                <th className="py-2 px-3">Expires</th>
                <th className="py-2 pl-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {coupons.map((coupon) => (
                <tr key={coupon.code}>
                  <td className="py-2.5 pr-4 font-mono font-bold text-brand-700">{coupon.code}</td>
                  <td className="py-2.5 px-3">
                    <Badge variant="brand">
                      {coupon.discountType === 'percentage'
                        ? `${coupon.discountValue}% OFF`
                        : `$${coupon.discountValue} OFF`}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-3 text-gray-600">
                    ${(coupon.minOrderAmount ?? 0).toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-gray-500">
                    {new Date(coupon.expiresAt).toLocaleDateString()}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(coupon.code)}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-rose-600"
                      aria-label={`Delete coupon ${coupon.code}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Promo Coupon">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="cpn-code" className="block text-xs font-semibold text-gray-700 mb-1">
              Promo Code
            </label>
            <input
              id="cpn-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SPRING15"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cpn-type" className="block text-xs font-semibold text-gray-700 mb-1">
                Discount Type
              </label>
              <select
                id="cpn-type"
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed ($)</option>
              </select>
            </div>
            <div>
              <label htmlFor="cpn-val" className="block text-xs font-semibold text-gray-700 mb-1">
                Value
              </label>
              <input
                id="cpn-val"
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="cpn-min" className="block text-xs font-semibold text-gray-700 mb-1">
              Minimum Order Subtotal ($)
            </label>
            <input
              id="cpn-min"
              type="number"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cpn-desc" className="block text-xs font-semibold text-gray-700 mb-1">
              Description
            </label>
            <input
              id="cpn-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="15% off seasonal promotion"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Create Coupon
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
