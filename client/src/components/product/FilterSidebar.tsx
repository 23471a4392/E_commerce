import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Star } from 'lucide-react';
import type { FilterState } from './CatalogFilters';

export interface FilterSidebarProps {
  availableCategories: { id: string; name: string; count: number }[];
  availableBrands: { id: string; name: string; count: number }[];
  priceRange: { min: number; max: number };
  currentFilters: FilterState;
  onChange: (next: FilterState) => void;
}

export function FilterSidebar({
  availableCategories,
  availableBrands,
  priceRange,
  currentFilters,
  onChange,
}: FilterSidebarProps): React.ReactElement {
  const [openSections, setOpenSections] = useState({
    categories: true,
    brands: true,
    price: true,
    rating: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleValue = (field: 'categories' | 'brands', id: string) => {
    const existing = currentFilters[field];
    const next = existing.includes(id) ? existing.filter((v) => v !== id) : [...existing, id];
    onChange({ ...currentFilters, [field]: next });
  };

  const resetAll = () => {
    onChange({
      ...currentFilters,
      search: '',
      categories: [],
      brands: [],
      minPrice: priceRange.min,
      maxPrice: priceRange.max,
      minRating: 0,
      inStockOnly: false,
    });
  };

  return (
    <aside
      aria-label="Catalog filters"
      className="rounded-2xl border border-gray-200 bg-white p-5 space-y-5"
    >
      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">Filters</h2>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="border-b border-gray-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('categories')}
          className="flex w-full items-center justify-between text-sm font-semibold text-gray-900"
          aria-expanded={openSections.categories}
        >
          <span>Categories</span>
          {openSections.categories ? (
            <ChevronUp className="h-4 w-4 text-gray-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-500" aria-hidden="true" />
          )}
        </button>
        {openSections.categories && (
          <div className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
            {availableCategories.map((cat) => (
              <label key={cat.id} className="flex items-center justify-between gap-2 text-sm cursor-pointer">
                <span className="flex items-center gap-2 text-gray-700">
                  <input
                    type="checkbox"
                    checked={currentFilters.categories.includes(cat.id)}
                    onChange={() => toggleValue('categories', cat.id)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{cat.name}</span>
                </span>
                <span className="text-xs text-gray-400">{cat.count}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="border-b border-gray-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('brands')}
          className="flex w-full items-center justify-between text-sm font-semibold text-gray-900"
          aria-expanded={openSections.brands}
        >
          <span>Brands</span>
          {openSections.brands ? (
            <ChevronUp className="h-4 w-4 text-gray-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-500" aria-hidden="true" />
          )}
        </button>
        {openSections.brands && (
          <div className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
            {availableBrands.map((brand) => (
              <label key={brand.id} className="flex items-center justify-between gap-2 text-sm cursor-pointer">
                <span className="flex items-center gap-2 text-gray-700">
                  <input
                    type="checkbox"
                    checked={currentFilters.brands.includes(brand.id)}
                    onChange={() => toggleValue('brands', brand.id)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{brand.name}</span>
                </span>
                <span className="text-xs text-gray-400">{brand.count}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="border-b border-gray-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('price')}
          className="flex w-full items-center justify-between text-sm font-semibold text-gray-900"
          aria-expanded={openSections.price}
        >
          <span>Price Range</span>
          {openSections.price ? (
            <ChevronUp className="h-4 w-4 text-gray-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-500" aria-hidden="true" />
          )}
        </button>
        {openSections.price && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="sidebar-min-price" className="block text-xs text-gray-500 mb-1">
                Min ($)
              </label>
              <input
                id="sidebar-min-price"
                type="number"
                min={priceRange.min}
                max={currentFilters.maxPrice}
                value={currentFilters.minPrice}
                onChange={(e) =>
                  onChange({
                    ...currentFilters,
                    minPrice: Math.max(priceRange.min, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sidebar-max-price" className="block text-xs text-gray-500 mb-1">
                Max ($)
              </label>
              <input
                id="sidebar-max-price"
                type="number"
                min={currentFilters.minPrice}
                max={priceRange.max}
                value={currentFilters.maxPrice}
                onChange={(e) =>
                  onChange({
                    ...currentFilters,
                    maxPrice: Math.min(priceRange.max, Number(e.target.value) || priceRange.max),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
        )}
      </div>

      <div className="border-b border-gray-100 pb-4">
        <button
          type="button"
          onClick={() => toggleSection('rating')}
          className="flex w-full items-center justify-between text-sm font-semibold text-gray-900"
          aria-expanded={openSections.rating}
        >
          <span>Minimum Rating</span>
          {openSections.rating ? (
            <ChevronUp className="h-4 w-4 text-gray-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-500" aria-hidden="true" />
          )}
        </button>
        {openSections.rating && (
          <div className="mt-3 space-y-1.5">
            {[4, 3, 2, 0].map((stars) => (
              <button
                key={stars}
                type="button"
                onClick={() => onChange({ ...currentFilters, minRating: stars })}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  currentFilters.minRating === stars
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {stars === 0 ? (
                    'Any rating'
                  ) : (
                    <>
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                      {stars}+ stars
                    </>
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <label className="flex items-center gap-2.5 text-sm font-medium text-gray-800 cursor-pointer">
        <input
          type="checkbox"
          checked={currentFilters.inStockOnly}
          onChange={(e) => onChange({ ...currentFilters, inStockOnly: e.target.checked })}
          className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
        />
        <span>In-stock items only</span>
      </label>
    </aside>
  );
}
