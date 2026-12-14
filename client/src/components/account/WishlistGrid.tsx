import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import type { Product } from '../../../../shared/types';
import { useCart, useToast, useWishlist } from '../../context';
import { productService } from '../../services';
import { ProductCard } from '../product/ProductCard';
import { EmptyState, ProductCardSkeleton } from '../ui';

export function WishlistGrid(): React.ReactElement {
  const { wishlistIds, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { success, error } = useToast();

  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    productService
      .getProducts({ limit: 50 })
      .then((res) => {
        if (active) setCatalogProducts(res.products);
      })
      .catch(() => {
        // Non-fatal fallback
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const wishlistedProducts = useMemo(
    () => catalogProducts.filter((p) => wishlistIds.includes(p.id)),
    [catalogProducts, wishlistIds]
  );

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ProductCardSkeleton />
        <ProductCardSkeleton />
      </div>
    );
  }

  if (wishlistedProducts.length === 0) {
    return (
      <EmptyState
        icon={<Heart className="h-6 w-6" aria-hidden="true" />}
        title="Your wishlist is empty"
        description="Save items while browsing the catalog to compare specs and track price drops."
        action={
          <Link
            to="/catalog"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Discover Products
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {wishlistedProducts.map((product) => (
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
          isWishlisted
          onAddToCart={(id, qty) => {
            const found = wishlistedProducts.find((p) => p.id === id);
            if (found) {
              addToCart(found, qty);
              success('Moved to cart', found.title);
            }
          }}
          onToggleWishlist={async (id) => {
            try {
              await toggleWishlist(id);
              success('Removed from wishlist');
            } catch (err) {
              error('Wishlist error', err instanceof Error ? err.message : 'Try again.');
            }
          }}
        />
      ))}
    </div>
  );
}
