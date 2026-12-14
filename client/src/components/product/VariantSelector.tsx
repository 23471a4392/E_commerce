import React from 'react';
import type { ProductAttributeOption, ProductVariant } from '../../../../shared/types';
import { Badge } from '../ui';

export interface VariantSelectorProps {
  variants: ProductVariant[];
  attributes?: ProductAttributeOption[];
  selectedVariantId?: string;
  onSelectVariant: (variant: ProductVariant) => void;
}

export function VariantSelector({
  variants,
  attributes = [],
  selectedVariantId,
  onSelectVariant,
}: VariantSelectorProps): React.ReactElement | null {
  if (variants.length === 0 && attributes.length === 0) {
    return null;
  }

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ||
    variants.find((v) => v.isDefault) ||
    variants[0];

  return (
    <div className="space-y-4">
      {variants.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-gray-900">Configuration / Option</span>
            {activeVariant && (
              <span className="text-xs text-gray-500">SKU: {activeVariant.sku}</span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Product variants">
            {variants.map((variant) => {
              const selected = variant.id === activeVariant?.id;
              const outOfStock = variant.stock <= 0;
              return (
                <button
                  key={variant.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={outOfStock}
                  onClick={() => onSelectVariant(variant)}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all ${
                    selected
                      ? 'border-brand-600 bg-brand-50 text-brand-950 ring-1 ring-brand-600'
                      : 'border-gray-200 bg-white text-gray-800 hover:border-gray-300'
                  } disabled:opacity-45 disabled:cursor-not-allowed`}
                >
                  <div>
                    <p className="font-semibold">{variant.name}</p>
                    <p className="text-xs text-gray-500">
                      {Object.entries(variant.attributes || {})
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' · ') || `$${variant.price.toFixed(2)}`}
                    </p>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <p className="font-bold">${variant.price.toFixed(2)}</p>
                    <Badge variant={outOfStock ? 'danger' : variant.stock <= 5 ? 'warning' : 'success'}>
                      {outOfStock ? 'Sold out' : `${variant.stock} left`}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {variants.length === 0 && attributes.length > 0 && (
        <div className="space-y-3">
          {attributes.map((attr) => (
            <div key={attr.name}>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">
                {attr.name}
              </p>
              <div className="flex flex-wrap gap-2">
                {attr.values.map((val) => (
                  <span
                    key={val}
                    className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700"
                  >
                    {val}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
