import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Store } from 'lucide-react';
import type { Product, VendorStore } from '../../../shared/types';
import { ProductCard } from '../components/product';
import { Badge, EmptyState, RatingStars, Skeleton } from '../components/ui';
import { useCart, useToast, useWishlist } from '../context';
import { enterpriseService, productService } from '../services';

export function VendorStorePage(): React.ReactElement {
  const { slug = '' } = useParams<{ slug: string }>();
  const [store, setStore] = useState<VendorStore | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { success, error } = useToast();

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setLoadError(null);

    enterpriseService
      .getVendorBySlug(slug)
      .then(async (vendorStore) => {
        if (!active) return;
        setStore(vendorStore);
        const res = await productService.getProducts({
          vendorId: vendorStore.vendorId,
          limit: 24,
        });
        if (active) setProducts(res.products);
      })
      .catch((err) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Vendor store not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (loadError || !store) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<Store className="h-6 w-6" aria-hidden="true" />}
          title="Vendor Store Not Found"
          description={loadError || 'This storefront does not exist or is no longer active.'}
          action={
            <Link
              to="/vendors"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Back to Vendors
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <Link
        to="/vendors"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        All Vendors
      </Link>

      <section className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2.5">
              <h1 className="text-3xl font-extrabold text-gray-900">{store.storeName}</h1>
              <Badge variant="success">{store.status}</Badge>
            </div>
            <RatingStars rating={store.rating} reviewCount={store.reviewCount} size="md" />
            <p className="text-sm text-gray-600 leading-relaxed">{store.description}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-xs text-gray-600 space-y-2 min-w-[220px]">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              <span>{store.address}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              <span>{store.contactEmail}</span>
            </p>
            <p className="font-semibold text-gray-800">
              {store.totalSales.toLocaleString()} completed orders
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="vendor-catalog-heading" className="space-y-6">
        <h2 id="vendor-catalog-heading" className="text-2xl font-bold text-gray-900">
          Storefront Catalog ({products.length})
        </h2>

        {products.length === 0 ? (
          <EmptyState
            title="No listed products for this vendor"
            description="Check the main marketplace catalog for all available items."
            action={
              <Link
                to="/catalog"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Browse Full Catalog
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
                isWishlisted={isWishlisted(product.id)}
                onAddToCart={(id, qty) => {
                  const found = products.find((p) => p.id === id);
                  if (found) {
                    addToCart(found, qty);
                    success('Added to cart', found.title);
                  }
                }}
                onToggleWishlist={async (id) => {
                  try {
                    await toggleWishlist(id);
                  } catch (err) {
                    error('Wishlist error', err instanceof Error ? err.message : 'Try again.');
                  }
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
