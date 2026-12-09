import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database';
import { PaginatedProducts, Product, ProductFilterQuery } from '../../../shared/types/product';
import { SearchEngineUtils } from '../../../shared/utils/search';
import { FormattingUtils } from '../../../shared/utils/formatting';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export interface CreateProductInput {
  title: string;
  subtitle?: string;
  description?: string;
  basePrice: number;
  compareAtPrice?: number;
  categoryId: string;
  brandId?: string;
  vendorId?: string;
  stockQuantity?: number;
  images?: string[];
  thumbnail?: string;
  tags?: string[];
  isFeatured?: boolean;
  isTrending?: boolean;
  isFlashDeal?: boolean;
}

export class ProductService {
  public static getProducts(query: ProductFilterQuery): PaginatedProducts {
    let list = db.getAllProducts();

    if (query.search && query.search.trim()) {
      const tokens = query.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
      list = list
        .map((product) => ({
          product,
          score: SearchEngineUtils.calculateRelevanceScore(product, tokens),
        }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.product);
    }

    if (query.categorySlug && query.categorySlug !== 'all') {
      list = list.filter(
        (p) => p.categorySlug === query.categorySlug || p.categoryId === query.categorySlug
      );
    }

    if (query.brandSlugs && query.brandSlugs.length > 0) {
      list = list.filter((p) =>
        query.brandSlugs!.includes(p.brandSlug || p.brandId) || query.brandSlugs!.includes(p.brandId)
      );
    }

    if (query.vendorId) {
      list = list.filter((p) => p.vendorId === query.vendorId);
    }
    if (query.minPrice !== undefined) {
      list = list.filter((p) => p.basePrice >= query.minPrice!);
    }
    if (query.maxPrice !== undefined) {
      list = list.filter((p) => p.basePrice <= query.maxPrice!);
    }
    if (query.rating !== undefined && query.rating > 0) {
      list = list.filter((p) => p.rating >= query.rating!);
    }
    if (query.inStockOnly) {
      list = list.filter((p) => p.inStock && p.stockQuantity > 0);
    }
    if (query.isFeatured) {
      list = list.filter((p) => p.isFeatured);
    }
    if (query.isFlashDeal) {
      list = list.filter((p) => p.isFlashDeal);
    }
    if (query.isTrending) {
      list = list.filter((p) => p.isTrending);
    }

    if (!query.search && query.sortBy) {
      switch (query.sortBy) {
        case 'price-asc':
          list.sort((a, b) => a.basePrice - b.basePrice);
          break;
        case 'price-desc':
          list.sort((a, b) => b.basePrice - a.basePrice);
          break;
        case 'rating':
          list.sort((a, b) => b.rating - a.rating);
          break;
        case 'newest':
          list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
        case 'discount':
          list.sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0));
          break;
        case 'popularity':
          list.sort((a, b) => b.reviewCount - a.reviewCount);
          break;
        case 'featured':
        default:
          list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
          break;
      }
    }

    const page = Math.max(1, query.page || 1);
    const limit = Math.max(1, Math.min(100, query.limit || 12));
    const total = list.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginated = list.slice(startIndex, startIndex + limit);

    const allPrices = db.getAllProducts().map((p) => p.basePrice);
    const minPrice = allPrices.length > 0 ? Math.min(...allPrices) : 0;
    const maxPrice = allPrices.length > 0 ? Math.max(...allPrices) : 2000;

    return {
      products: paginated,
      total,
      page,
      limit,
      totalPages,
      availableCategories: db.getCategories(),
      availableBrands: db.getBrands(),
      priceRange: { min: minPrice, max: maxPrice },
    };
  }

  public static getProductBySlug(slug: string): Product {
    const product = db.getProductBySlug(slug) || db.getProductById(slug);
    if (!product) {
      throw new NotFoundError('Product', slug);
    }
    return product;
  }

  public static getFeaturedProducts(limit: number = 8): Product[] {
    return db.getAllProducts().filter((p) => p.isFeatured).slice(0, limit);
  }

  public static getTrendingProducts(limit: number = 8): Product[] {
    return db.getAllProducts().filter((p) => p.isTrending || p.isFlashDeal).slice(0, limit);
  }

  public static getRelatedProducts(productId: string, limit: number = 4): Product[] {
    const target = db.getProductById(productId);
    if (!target) throw new NotFoundError('Product', productId);

    return db
      .getAllProducts()
      .filter((p) => p.id !== target.id && (p.categoryId === target.categoryId || p.brandId === target.brandId))
      .sort((a, b) => {
        const aScore = (a.categoryId === target.categoryId ? 2 : 0) + (a.brandId === target.brandId ? 1 : 0);
        const bScore = (b.categoryId === target.categoryId ? 2 : 0) + (b.brandId === target.brandId ? 1 : 0);
        return bScore - aScore || b.rating - a.rating;
      })
      .slice(0, limit);
  }

  public static getAutocompleteSuggestions(prefix: string, limit: number = 8): { title: string; slug: string; categoryName: string; price: number }[] {
    const q = prefix.trim().toLowerCase();
    if (q.length < 2) return [];
    return db
      .getAllProducts()
      .filter((p) => p.title.toLowerCase().includes(q) || p.brandName.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q)))
      .slice(0, limit)
      .map((p) => ({
        title: p.title,
        slug: p.slug,
        categoryName: p.categoryName,
        price: p.basePrice,
      }));
  }

  public static createProduct(input: CreateProductInput): Product {
    if (!input.title || input.title.trim().length < 2) {
      throw new ValidationError('Product title must be at least 2 characters.');
    }
    if (!Number.isFinite(Number(input.basePrice)) || Number(input.basePrice) <= 0) {
      throw new ValidationError('Product basePrice must be greater than 0.');
    }
    if (!input.categoryId) {
      throw new ValidationError('categoryId is required.');
    }

    const category = db.getCategoryById(input.categoryId);
    const brand = input.brandId ? db.getBrandById(input.brandId) : undefined;
    const slugBase = FormattingUtils.slugify(input.title);
    const basePrice = Number(input.basePrice);
    const compareAtPrice = input.compareAtPrice ? Number(input.compareAtPrice) : undefined;
    const stockQuantity = Math.max(0, Number(input.stockQuantity ?? 50));

    const newProduct: Product = {
      id: `prod-${uuidv4().slice(0, 8)}`,
      slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
      title: input.title.trim(),
      subtitle: input.subtitle?.trim() || '',
      description: input.description?.trim() || '',
      basePrice,
      compareAtPrice,
      discountPercentage:
        compareAtPrice && compareAtPrice > basePrice
          ? Math.round(((compareAtPrice - basePrice) / compareAtPrice) * 100)
          : undefined,
      categoryId: input.categoryId,
      categoryName: category?.name || 'General',
      categorySlug: category?.slug,
      brandId: input.brandId || 'b-quantum',
      brandName: brand?.name || 'Quantum Tech',
      brandSlug: brand?.slug,
      vendorId: input.vendorId,
      images: input.images?.length ? input.images : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'],
      thumbnail: input.thumbnail || input.images?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',
      rating: 5.0,
      reviewCount: 0,
      inStock: stockQuantity > 0,
      stockQuantity,
      isFeatured: Boolean(input.isFeatured),
      isTrending: Boolean(input.isTrending),
      isFlashDeal: Boolean(input.isFlashDeal),
      tags: input.tags || [],
      variants: [],
      attributes: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return db.createProduct(newProduct);
  }

  public static updateProduct(id: string, patch: Partial<Product>): Product {
    const updated = db.updateProduct(id, patch);
    if (!updated) throw new NotFoundError('Product', id);
    return updated;
  }

  public static deleteProduct(id: string): void {
    const deleted = db.deleteProduct(id);
    if (!deleted) throw new NotFoundError('Product', id);
  }
}
