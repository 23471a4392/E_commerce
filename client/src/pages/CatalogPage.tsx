import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, RefreshCw } from 'lucide-react';
import type { Brand, Category, Product, ProductFilterQuery } from '../../../shared/types';
import { ActiveFilterChips } from '../components/product/ActiveFilterChips';
import { CatalogFilters, type FilterState } from '../components/product/CatalogFilters';
import { FilterSidebar } from '../components/product/FilterSidebar';
import { ProductCard } from '../components/product/ProductCard';
import { Button, EmptyState, Pagination, ProductCardSkeleton } from '../components/ui';
import { useCart, useToast, useWishlist } from '../context';
import { productService } from '../services';

const DEFAULT_PRICE_RANGE = { min: 0, max: 5000 };
const PAGE_SIZE = 12;

function toApiSort(
  sortBy: FilterState['sortBy']
): ProductFilterQuery['sortBy'] {
  if (sortBy === 'bestselling') return 'popularity';
  return sortBy;
}

export function CatalogPage(): React.ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { success, error } = useToast();

  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const featuredOnly = searchParams.get('featured') === 'true';
  const flashDealOnly = searchParams.get('flashDeal') === 'true';

  const currentFilters = useMemo<FilterState>(() => {
    const rawCat = searchParams.get('category');
    const rawBrands = searchParams.get('brands');
    const rawSort = searchParams.get('sortBy');
    const allowedSorts = ['featured', 'price-asc', 'price-desc', 'newest', 'rating', 'bestselling'];
    const sortBy = (
      rawSort && allowedSorts.includes(rawSort)
        ? rawSort
        : rawSort === 'popularity'
          ? 'bestselling'
          : 'featured'
    ) as FilterState['sortBy'];

    return {
      search: searchParams.get('search') || '',
      categories: rawCat ? rawCat.split(',').filter(Boolean) : [],
      brands: rawBrands ? rawBrands.split(',').filter(Boolean) : [],
      minPrice: Number(searchParams.get('minPrice')) || DEFAULT_PRICE_RANGE.min,
      maxPrice: Number(searchParams.get('maxPrice')) || DEFAULT_PRICE_RANGE.max,
      minRating: Number(searchParams.get('rating')) || 0,
      inStockOnly: searchParams.get('inStock') === 'true',
      sortBy,
      viewMode: searchParams.get('view') === 'list' ? 'list' : 'grid',
    };
  }, [searchParams]);

  const updateUrlFromFilters = useCallback(
    (next: FilterState, nextPage = 1) => {
      const params = new URLSearchParams();
      if (next.search.trim()) params.set('search', next.search.trim());
      if (next.categories.length > 0) params.set('category', next.categories[0]);
      if (next.brands.length > 0) params.set('brands', next.brands.join(','));
      if (next.minPrice > DEFAULT_PRICE_RANGE.min) params.set('minPrice', String(next.minPrice));
      if (next.maxPrice < DEFAULT_PRICE_RANGE.max) params.set('maxPrice', String(next.maxPrice));
      if (next.minRating > 0) params.set('rating', String(next.minRating));
      if (next.inStockOnly) params.set('inStock', 'true');
      if (next.sortBy !== 'featured') params.set('sortBy', next.sortBy);
      if (next.viewMode === 'list') params.set('view', 'list');
      if (featuredOnly) params.set('featured', 'true');
      if (flashDealOnly) params.set('flashDeal', 'true');
      if (nextPage > 1) params.set('page', String(nextPage));
      setSearchParams(params);
    },
    [featuredOnly, flashDealOnly, setSearchParams]
  );

  useEffect(() => {
    let active = true;
    Promise.all([productService.getCategories(), productService.getBrands()])
      .then(([cats, brs]) => {
        if (!active) return;
        setCategories(cats);
        setBrands(brs);
      })
      .catch(() => {
        // Categories/brands are non-fatal for catalog listing
      });
    return () => {
      active = false;
    };
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await productService.getProducts({
        search: currentFilters.search || undefined,
        categorySlug: currentFilters.categories[0] || undefined,
        brandSlugs: currentFilters.brands.length > 0 ? currentFilters.brands : undefined,
        minPrice:
          currentFilters.minPrice > DEFAULT_PRICE_RANGE.min
            ? currentFilters.minPrice
            : undefined,
        maxPrice:
          currentFilters.maxPrice < DEFAULT_PRICE_RANGE.max
            ? currentFilters.maxPrice
            : undefined,
        rating: currentFilters.minRating > 0 ? currentFilters.minRating : undefined,
        inStockOnly: currentFilters.inStockOnly || undefined,
        isFeatured: featuredOnly || undefined,
        isFlashDeal: flashDealOnly || undefined,
        sortBy: toApiSort(currentFilters.sortBy),
        page,
        limit: PAGE_SIZE,
      });
      setProducts(res.products);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load catalog products.');
    } finally {
      setLoading(false);
    }
  }, [currentFilters, featuredOnly, flashDealOnly, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const availableCategories = useMemo(
    () => categories.map((c) => ({ id: c.slug, name: c.name, count: c.productCount ?? 0 })),
    [categories]
  );

  const availableBrands = useMemo(
    () => brands.map((b) => ({ id: b.slug, name: b.name, count: 0 })),
    [brands]
  );

  const categoryNames = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.slug, c.name])),
    [categories]
  );

  const brandNames = useMemo(
    () => Object.fromEntries(brands.map((b) => [b.slug, b.name])),
    [brands]
  );

  const handleAddToCart = (id: string, qty: number) => {
    const prod = products.find((p) => p.id === id);
    if (!prod) return;
    addToCart(prod, qty);
    success('Added to cart', `${prod.title} (x${qty})`);
  };

  const handleToggleWishlist = async (id: string) => {
    try {
      const added = await toggleWishlist(id);
      success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      error('Wishlist error', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
            {flashDealOnly ? 'Flash Deals' : featuredOnly ? 'Featured Collection' : 'Product Catalog'}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Filter by category, partner brand, rating, or price range with live inventory checks.
          </p>
        </div>
      </div>

      <CatalogFilters
        availableCategories={availableCategories}
        availableBrands={availableBrands}
        priceRange={DEFAULT_PRICE_RANGE}
        currentFilters={currentFilters}
        onChange={(next) => updateUrlFromFilters(next, 1)}
        totalResults={total}
        isLoading={loading}
      />

      <ActiveFilterChips
        filters={currentFilters}
        priceRange={DEFAULT_PRICE_RANGE}
        categoryNames={categoryNames}
        brandNames={brandNames}
        onChange={(next) => updateUrlFromFilters(next, 1)}
      />

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-900"
        >
          <span>{loadError}</span>
          <Button variant="outline" size="sm" onClick={loadProducts}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="hidden lg:block lg:col-span-3">
          <div className="sticky top-28">
            <FilterSidebar
              availableCategories={availableCategories}
              availableBrands={availableBrands}
              priceRange={DEFAULT_PRICE_RANGE}
              currentFilters={currentFilters}
              onChange={(next) => updateUrlFromFilters(next, 1)}
            />
          </div>
        </div>

        <div className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="h-6 w-6" aria-hidden="true" />}
              title="No matching products found"
              description="Try clearing some filters or widening your price range to explore more items."
              action={
                <Button
                  variant="primary"
                  onClick={() =>
                    setSearchParams(new URLSearchParams())
                  }
                >
                  Clear All Filters
                </Button>
              }
            />
          ) : (
            <>
              <div
                className={
                  currentFilters.viewMode === 'list'
                    ? 'flex flex-col gap-4'
                    : 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3'
                }
              >
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    slug={product.slug}
                    title={product.title}
                    price={product.basePrice}
                    originalPrice={product.compareAtPrice}
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                    imageUrl={product.thumbnail || product.images[0] || ''}
                    brand={product.brandName}
                    category={product.categoryName}
                    inStock={product.inStock}
                    isNew={product.isNewArrival}
                    isFeatured={product.isFeatured}
                    discountPercent={product.discountPercentage}
                    tags={product.tags}
                    viewMode={currentFilters.viewMode}
                    isWishlisted={isWishlisted(product.id)}
                    onAddToCart={handleAddToCart}
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>

              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(nextPage) => updateUrlFromFilters(currentFilters, nextPage)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
