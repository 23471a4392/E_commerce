import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import type { Product, ProductReview, ProductVariant } from '../../../shared/types';
import {
  ProductCard,
  ProductGallery,
  ProductQA,
  ProductReviews,
  VariantSelector,
} from '../components/product';
import { Badge, Button, EmptyState, RatingStars, Skeleton } from '../components/ui';
import { useCart, useRecentlyViewed, useToast, useWishlist } from '../context';
import { productService } from '../services';

export function ProductDetailPage(): React.ReactElement {
  const { slug = '' } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [histogram, setHistogram] = useState<Record<number, number>>({});
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { recordView } = useRecentlyViewed();
  const { success, error } = useToast();

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setNotFoundError(null);
    setQuantity(1);

    productService
      .getProductBySlug(slug)
      .then(async (prod) => {
        if (!active) return;
        setProduct(prod);
        const defaultVar = prod.variants.find((v) => v.isDefault) || prod.variants[0];
        setSelectedVariant(defaultVar);
        recordView(prod);

        const [revRes, relRes] = await Promise.allSettled([
          productService.getProductReviews(prod.id),
          productService.getRelated(prod.id, 4),
        ]);
        if (!active) return;

        if (revRes.status === 'fulfilled') {
          setReviews(revRes.value.reviews);
          setAvgRating(revRes.value.averageRating || prod.rating);
          setTotalReviews(revRes.value.totalReviews);
          setHistogram(revRes.value.histogram || {});
        } else {
          setAvgRating(prod.rating);
          setTotalReviews(prod.reviewCount);
        }

        if (relRes.status === 'fulfilled') {
          setRelated(relRes.value);
        }
      })
      .catch((err) => {
        if (active) {
          setNotFoundError(err instanceof Error ? err.message : 'Product not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, recordView]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Skeleton className="aspect-square w-full rounded-2xl" />
        </div>
        <div className="lg:col-span-6 space-y-4">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-28 w-full" />
        </div>
      </div>
    );
  }

  if (notFoundError || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title="Product Unavailable"
          description={notFoundError || 'The requested item could not be found.'}
          action={
            <Link
              to="/catalog"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Return to Catalog
            </Link>
          }
        />
      </div>
    );
  }

  const effectivePrice = selectedVariant?.price ?? product.basePrice;
  const effectiveCompare = selectedVariant?.compareAtPrice ?? product.compareAtPrice;
  const maxStock = Math.max(0, selectedVariant?.stock ?? product.stockQuantity);
  const inStock = maxStock > 0 && product.inStock;
  const wishlisted = isWishlisted(product.id);

  const handleAddToCart = () => {
    if (!inStock) return;
    addToCart(product, quantity, selectedVariant);
    success('Added to cart', `${product.title} (x${quantity})`);
  };

  const handleWishlistClick = async () => {
    try {
      const added = await toggleWishlist(product.id);
      success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      error('Wishlist error', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-14">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link to="/" className="hover:text-brand-600">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link to="/catalog" className="hover:text-brand-600">Catalog</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="truncate font-medium text-gray-900">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ProductGallery
            title={product.title}
            images={product.images}
            thumbnail={selectedVariant?.imageUrl || product.thumbnail}
          />
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge variant="brand">{product.brandName}</Badge>
              <Badge variant="neutral">{product.categoryName}</Badge>
              {product.isFlashDeal && <Badge variant="danger">Flash Deal</Badge>}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
              {product.title}
            </h1>
            {product.subtitle && (
              <p className="mt-1 text-sm text-gray-600">{product.subtitle}</p>
            )}

            <div className="mt-3 flex items-center gap-4">
              <RatingStars rating={avgRating || product.rating} reviewCount={totalReviews} size="md" />
              <Badge variant={inStock ? 'success' : 'danger'}>
                {inStock ? `${maxStock} in stock` : 'Out of stock'}
              </Badge>
            </div>
          </div>

          <div className="flex items-baseline gap-3 border-y border-gray-200 py-4">
            <span className="text-3xl font-extrabold text-gray-900">
              ${effectivePrice.toFixed(2)}
            </span>
            {effectiveCompare && effectiveCompare > effectivePrice && (
              <span className="text-lg text-gray-400 line-through">
                ${effectiveCompare.toFixed(2)}
              </span>
            )}
          </div>

          <p className="text-sm leading-relaxed text-gray-700">{product.description}</p>

          <VariantSelector
            variants={product.variants}
            attributes={product.attributes}
            selectedVariantId={selectedVariant?.id}
            onSelectVariant={setSelectedVariant}
          />

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-xl border border-gray-300 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-3 text-gray-600 hover:bg-gray-50"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                disabled={quantity >= maxStock}
                className="p-3 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <Button
              size="lg"
              disabled={!inStock}
              onClick={handleAddToCart}
              className="flex-1 min-w-[180px]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {inStock ? 'Add to Cart' : 'Currently Out of Stock'}
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={handleWishlistClick}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <Heart
                className={`h-4 w-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-600'}`}
                aria-hidden="true"
              />
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2 text-xs text-gray-700">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-brand-600 shrink-0" aria-hidden="true" />
              <span>Free standard shipping over $75 · Multi-DC fulfillment</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-brand-600 shrink-0" aria-hidden="true" />
              <span>30-day returns &amp; 1-year buyer protection</span>
            </div>
          </div>

          {product.specifications && product.specifications.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3">
                Specifications
              </h2>
              <dl className="divide-y divide-gray-100 text-sm">
                {product.specifications.map((spec, idx) => (
                  <div key={`${spec.name}-${idx}`} className="flex justify-between py-2 gap-4">
                    <dt className="text-gray-500">{spec.name}</dt>
                    <dd className="font-medium text-gray-900 text-right">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      <ProductReviews
        productId={product.id}
        reviews={reviews}
        averageRating={avgRating}
        totalReviews={totalReviews}
        histogram={histogram}
        onReviewAdded={(created) => {
          setReviews((prev) => [created, ...prev]);
          setTotalReviews((c) => c + 1);
        }}
        onHelpfulUpdated={(updated) => {
          setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        }}
      />

      <ProductQA productTitle={product.title} />

      {related.length > 0 && (
        <section aria-labelledby="pdp-related-heading">
          <h2 id="pdp-related-heading" className="text-2xl font-bold text-gray-900 mb-6">
            Related Products
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                id={item.id}
                slug={item.slug}
                title={item.title}
                price={item.basePrice}
                originalPrice={item.compareAtPrice}
                rating={item.rating}
                reviewCount={item.reviewCount}
                imageUrl={item.thumbnail || item.images[0] || ''}
                brand={item.brandName}
                category={item.categoryName}
                inStock={item.inStock}
                isWishlisted={isWishlisted(item.id)}
                onAddToCart={(id, qty) => {
                  const found = related.find((r) => r.id === id);
                  if (found) {
                    addToCart(found, qty);
                    success('Added to cart', `${found.title} (x${qty})`);
                  }
                }}
                onToggleWishlist={async (id) => {
                  await toggleWishlist(id);
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
