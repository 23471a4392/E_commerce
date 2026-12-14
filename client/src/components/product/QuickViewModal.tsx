import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Heart, ShoppingBag } from 'lucide-react';
import type { Product, ProductVariant } from '../../../../shared/types';
import { useCart, useToast, useWishlist } from '../../context';
import { Badge, Button, Modal, RatingStars } from '../ui';
import { VariantSelector } from './VariantSelector';

export interface QuickViewModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

export function QuickViewModal({
  product,
  isOpen,
  onClose,
}: QuickViewModalProps): React.ReactElement | null {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { success, error } = useToast();

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    const defaultVariant =
      product.variants.find((v) => v.isDefault) || product.variants[0];
    setSelectedVariant(defaultVariant);
    setQuantity(1);
  }, [product]);

  if (!product) return null;

  const effectivePrice = selectedVariant?.price ?? product.basePrice;
  const maxStock = Math.max(0, selectedVariant?.stock ?? product.stockQuantity);
  const inStock = maxStock > 0 && product.inStock;
  const wishlisted = isWishlisted(product.id);

  const handleAdd = () => {
    if (!inStock) return;
    addToCart(product, quantity, selectedVariant);
    success('Added to cart', `${product.title} (x${quantity})`);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={product.title} size="lg">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <img
            src={
              selectedVariant?.imageUrl ||
              product.thumbnail ||
              product.images[0] ||
              'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'
            }
            alt={product.title}
            className="aspect-square w-full rounded-xl border border-gray-200 object-cover bg-gray-100"
          />
        </div>

        <div className="md:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">{product.brandName}</Badge>
            <Badge variant="neutral">{product.categoryName}</Badge>
            <Badge variant={inStock ? 'success' : 'danger'}>
              {inStock ? `${maxStock} in stock` : 'Out of stock'}
            </Badge>
          </div>

          <RatingStars rating={product.rating} reviewCount={product.reviewCount} />

          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl font-extrabold text-gray-900">
              ${effectivePrice.toFixed(2)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > effectivePrice && (
              <span className="text-sm text-gray-400 line-through">
                ${product.compareAtPrice.toFixed(2)}
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-gray-600 line-clamp-3">
            {product.shortDescription || product.description}
          </p>

          <VariantSelector
            variants={product.variants}
            attributes={product.attributes}
            selectedVariantId={selectedVariant?.id}
            onSelectVariant={setSelectedVariant}
          />

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <input
              type="number"
              min={1}
              max={Math.max(1, maxStock)}
              value={quantity}
              onChange={(e) =>
                setQuantity(Math.max(1, Math.min(Math.max(1, maxStock), Number(e.target.value) || 1)))
              }
              aria-label="Quick view quantity"
              className="w-16 rounded-lg border border-gray-300 px-2.5 py-2 text-center text-sm font-semibold"
            />
            <Button disabled={!inStock} onClick={handleAdd} className="flex-1">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Add to Cart
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  const added = await toggleWishlist(product.id);
                  success(added ? 'Saved to wishlist' : 'Removed from wishlist');
                } catch (err) {
                  error('Wishlist error', err instanceof Error ? err.message : 'Try again.');
                }
              }}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <Heart
                className={`h-4 w-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-600'}`}
                aria-hidden="true"
              />
            </Button>
          </div>

          <Link
            to={`/product/${product.slug}`}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline pt-1"
          >
            View full specifications &amp; reviews
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Modal>
  );
}
