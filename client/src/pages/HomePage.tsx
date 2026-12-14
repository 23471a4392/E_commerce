import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, TrendingUp } from 'lucide-react';
import type { Brand, Category, Product } from '../../../shared/types';
import { HeroSection, PromoBanner } from '../components/home';
import { ProductCard } from '../components/product/ProductCard';
import { Button, ProductCardSkeleton } from '../components/ui';
import { useCart, useRecentlyViewed, useToast, useWishlist } from '../context';
import { productService } from '../services';

export function HomePage(): React.ReactElement {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { items: recentlyViewed } = useRecentlyViewed();
  const { success, error } = useToast();

  const loadStorefrontData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [featRes, trendRes, catRes, brandRes] = await Promise.all([
        productService.getFeatured(8),
        productService.getTrending(4),
        productService.getCategories(),
        productService.getBrands(),
      ]);
      setFeatured(featRes);
      setTrending(trendRes);
      setCategories(catRes);
      setBrands(brandRes);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load storefront catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStorefrontData();
  }, [loadStorefrontData]);

  const handleAddProduct = (productList: Product[], productId: string, qty: number) => {
    const target = productList.find((p) => p.id === productId);
    if (!target) return;
    addToCart(target, qty);
    success('Added to cart', `${target.title} (x${qty})`);
  };

  const handleToggleWishlist = async (productId: string) => {
    try {
      const added = await toggleWishlist(productId);
      success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      error('Wishlist update failed', err instanceof Error ? err.message : 'Try again shortly.');
    }
  };

  return (
    <div className="pb-16">
      <HeroSection categories={categories} />
      <PromoBanner />

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8 space-y-14">
        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-900"
          >
            <span>{loadError}</span>
            <Button variant="outline" size="sm" onClick={loadStorefrontData}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          </div>
        )}

        {categories.length > 0 && (
          <section aria-labelledby="home-categories-heading">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 id="home-categories-heading" className="text-2xl font-bold text-gray-900">
                  Shop by Category
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Curated departments across hardware, studio accessories, lifestyle, and gear.
                </p>
              </div>
              <Link
                to="/catalog"
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                All Categories <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/catalog?category=${encodeURIComponent(cat.slug)}`}
                  className="group rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-brand-300 hover:shadow-md transition-all"
                >
                  <p className="font-semibold text-gray-900 group-hover:text-brand-600 truncate">
                    {cat.name}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 line-clamp-2">{cat.description}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="home-featured-heading">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 id="home-featured-heading" className="text-2xl font-bold text-gray-900">
                Featured Products
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Handpicked top-rated items ready for immediate dispatch.
              </p>
            </div>
            <Link
              to="/catalog?featured=true"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              View All <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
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
                  isWishlisted={isWishlisted(product.id)}
                  onAddToCart={(id, qty) => handleAddProduct(featured, id, qty)}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))}
            </div>
          )}
        </section>

        {trending.length > 0 && (
          <section aria-labelledby="home-trending-heading">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-brand-600" aria-hidden="true" />
                <h2 id="home-trending-heading" className="text-2xl font-bold text-gray-900">
                  Trending Now
                </h2>
              </div>
              <Link
                to="/catalog?sortBy=popularity"
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                Explore Trending <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {trending.map((product) => (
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
                  isWishlisted={isWishlisted(product.id)}
                  onAddToCart={(id, qty) => handleAddProduct(trending, id, qty)}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))}
            </div>
          </section>
        )}

        {brands.length > 0 && (
          <section aria-labelledby="home-brands-heading" className="rounded-2xl border border-gray-200 bg-white p-6">
            <h2 id="home-brands-heading" className="text-lg font-bold text-gray-900 mb-4">
              Authorized Partner Brands
            </h2>
            <div className="flex flex-wrap gap-3">
              {brands.map((brand) => (
                <Link
                  key={brand.id}
                  to={`/catalog?brands=${encodeURIComponent(brand.slug)}`}
                  className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-800 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                >
                  {brand.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {recentlyViewed.length > 0 && (
          <section aria-labelledby="home-recent-heading">
            <h2 id="home-recent-heading" className="text-xl font-bold text-gray-900 mb-4">
              Recently Viewed
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {recentlyViewed.slice(0, 6).map((item) => (
                <Link
                  key={item.id}
                  to={`/product/${item.slug}`}
                  className="rounded-xl border border-gray-200 bg-white p-3 hover:border-brand-300 transition-colors"
                >
                  <img
                    src={item.thumbnail || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=240&q=80'}
                    alt={item.title}
                    className="aspect-square w-full rounded-lg object-cover bg-gray-100"
                  />
                  <p className="mt-2 text-xs font-semibold text-gray-900 truncate">{item.title}</p>
                  <p className="text-xs font-bold text-brand-600">${item.basePrice.toFixed(2)}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
