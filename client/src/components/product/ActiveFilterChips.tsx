import React from 'react';
import { X } from 'lucide-react';
import type { FilterState } from './CatalogFilters';

export interface ActiveFilterChipsProps {
  filters: FilterState;
  priceRange: { min: number; max: number };
  categoryNames?: Record<string, string>;
  brandNames?: Record<string, string>;
  onChange: (next: FilterState) => void;
}

interface ChipItem {
  key: string;
  label: string;
  onRemove: () => void;
}

export function ActiveFilterChips({
  filters,
  priceRange,
  categoryNames = {},
  brandNames = {},
  onChange,
}: ActiveFilterChipsProps): React.ReactElement | null {
  const chips: ChipItem[] = [];

  if (filters.search.trim()) {
    chips.push({
      key: 'search',
      label: `Search: "${filters.search.trim()}"`,
      onRemove: () => onChange({ ...filters, search: '' }),
    });
  }

  for (const cat of filters.categories) {
    chips.push({
      key: `cat-${cat}`,
      label: categoryNames[cat] || cat,
      onRemove: () =>
        onChange({ ...filters, categories: filters.categories.filter((c) => c !== cat) }),
    });
  }

  for (const brand of filters.brands) {
    chips.push({
      key: `brand-${brand}`,
      label: brandNames[brand] || brand,
      onRemove: () =>
        onChange({ ...filters, brands: filters.brands.filter((b) => b !== brand) }),
    });
  }

  if (filters.minPrice > priceRange.min || filters.maxPrice < priceRange.max) {
    chips.push({
      key: 'price',
      label: `$${filters.minPrice} - $${filters.maxPrice}`,
      onRemove: () =>
        onChange({ ...filters, minPrice: priceRange.min, maxPrice: priceRange.max }),
    });
  }

  if (filters.minRating > 0) {
    chips.push({
      key: 'rating',
      label: `${filters.minRating}+ stars`,
      onRemove: () => onChange({ ...filters, minRating: 0 }),
    });
  }

  if (filters.inStockOnly) {
    chips.push({
      key: 'stock',
      label: 'In stock only',
      onRemove: () => onChange({ ...filters, inStockOnly: false }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            className="rounded-full p-0.5 hover:bg-brand-100"
            aria-label={`Remove filter ${chip.label}`}
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange({
            ...filters,
            search: '',
            categories: [],
            brands: [],
            minPrice: priceRange.min,
            maxPrice: priceRange.max,
            minRating: 0,
            inStockOnly: false,
          })
        }
        className="text-xs font-semibold text-gray-600 hover:text-gray-900 underline ml-1"
      >
        Clear all
      </button>
    </div>
  );
}
