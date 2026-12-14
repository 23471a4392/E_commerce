import type {
  Brand,
  Category,
  Product,
  ProductFilterQuery,
  ProductReview,
} from '../../../shared/types';
import { apiClient, type QueryParams } from './apiClient';

export interface PaginatedProductsResponse {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductReviewsResponse {
  reviews: ProductReview[];
  averageRating: number;
  totalReviews: number;
  histogram: Record<number, number>;
}

function toCatalogQueryParams(query: ProductFilterQuery): QueryParams {
  return {
    search: query.search,
    category: query.categorySlug,
    brands: query.brandSlugs,
    vendorId: query.vendorId,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    rating: query.rating,
    inStock: query.inStockOnly ? 'true' : undefined,
    featured: query.isFeatured ? 'true' : undefined,
    flashDeal: query.isFlashDeal ? 'true' : undefined,
    sortBy: query.sortBy,
    page: query.page,
    limit: query.limit,
  };
}

export const productService = {
  getProducts(query: ProductFilterQuery = {}): Promise<PaginatedProductsResponse> {
    return apiClient.get<PaginatedProductsResponse>('/products', {
      params: toCatalogQueryParams(query),
    });
  },

  getProductBySlug(slug: string): Promise<Product> {
    return apiClient.get<Product>(`/products/${encodeURIComponent(slug)}`);
  },

  getFeatured(limit = 8): Promise<Product[]> {
    return apiClient.get<Product[]>('/products/featured', { params: { limit } });
  },

  getTrending(limit = 8): Promise<Product[]> {
    return apiClient.get<Product[]>('/products/trending', { params: { limit } });
  },

  getRelated(productId: string, limit = 4): Promise<Product[]> {
    return apiClient.get<Product[]>(`/products/${encodeURIComponent(productId)}/related`, {
      params: { limit },
    });
  },

  getAutocomplete(q: string, limit = 8): Promise<string[]> {
    return apiClient.get<string[]>('/products/autocomplete', { params: { q, limit } });
  },

  getCategories(): Promise<Category[]> {
    return apiClient.get<Category[]>('/categories');
  },

  getBrands(): Promise<Brand[]> {
    return apiClient.get<Brand[]>('/brands');
  },

  getProductReviews(productId: string): Promise<ProductReviewsResponse> {
    return apiClient.get<ProductReviewsResponse>(`/reviews/${encodeURIComponent(productId)}`);
  },

  createReview(payload: {
    productId: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<ProductReview> {
    return apiClient.post<ProductReview>('/reviews', payload);
  },

  markReviewHelpful(reviewId: string): Promise<ProductReview> {
    return apiClient.post<ProductReview>(`/reviews/${encodeURIComponent(reviewId)}/helpful`);
  },
};
