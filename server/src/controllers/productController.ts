import { Request, Response } from 'express';
import { ProductService } from '../services/productService';
import { ProductFilterQuery } from '../../../shared/types/product';

export async function getProducts(req: Request, res: Response): Promise<void> {
  const query: ProductFilterQuery = {
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    categorySlug: typeof req.query.category === 'string' ? req.query.category : undefined,
    brandSlugs:
      typeof req.query.brands === 'string' && req.query.brands.trim()
        ? req.query.brands.split(',').map((b) => b.trim()).filter(Boolean)
        : undefined,
    vendorId: typeof req.query.vendorId === 'string' ? req.query.vendorId : undefined,
    minPrice: req.query.minPrice !== undefined ? parseFloat(String(req.query.minPrice)) : undefined,
    maxPrice: req.query.maxPrice !== undefined ? parseFloat(String(req.query.maxPrice)) : undefined,
    rating: req.query.rating !== undefined ? parseFloat(String(req.query.rating)) : undefined,
    inStockOnly: req.query.inStock === 'true',
    isFeatured: req.query.featured === 'true' ? true : undefined,
    isFlashDeal: req.query.flashDeal === 'true' ? true : undefined,
    sortBy: (typeof req.query.sortBy === 'string'
      ? req.query.sortBy
      : 'featured') as ProductFilterQuery['sortBy'],
    page: req.query.page !== undefined ? parseInt(String(req.query.page), 10) : 1,
    limit: req.query.limit !== undefined ? parseInt(String(req.query.limit), 10) : 12,
  };

  const result = ProductService.getProducts(query);
  res.json({ success: true, data: result });
}

export async function getProductBySlug(req: Request, res: Response): Promise<void> {
  const product = ProductService.getProductBySlug(String(req.params.slug));
  res.json({ success: true, data: product });
}

export async function getFeaturedProducts(req: Request, res: Response): Promise<void> {
  const limit = req.query.limit ? Math.min(24, Math.max(1, Number(req.query.limit))) : 8;
  res.json({ success: true, data: ProductService.getFeaturedProducts(limit) });
}

export async function getTrendingProducts(req: Request, res: Response): Promise<void> {
  const limit = req.query.limit ? Math.min(24, Math.max(1, Number(req.query.limit))) : 8;
  res.json({ success: true, data: ProductService.getTrendingProducts(limit) });
}

export async function getRelatedProducts(req: Request, res: Response): Promise<void> {
  const limit = req.query.limit ? Math.min(12, Math.max(1, Number(req.query.limit))) : 4;
  const products = ProductService.getRelatedProducts(String(req.params.id), limit);
  res.json({ success: true, data: products });
}

export async function getAutocomplete(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const limit = req.query.limit ? Math.min(15, Math.max(1, Number(req.query.limit))) : 8;
  res.json({ success: true, data: ProductService.getAutocompleteSuggestions(q, limit) });
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  const created = ProductService.createProduct(req.body || {});
  res.status(201).json({ success: true, data: created });
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  const updated = ProductService.updateProduct(String(req.params.id), req.body || {});
  res.json({ success: true, data: updated });
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  ProductService.deleteProduct(String(req.params.id));
  res.json({ success: true, message: 'Product deleted successfully' });
}
