import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';
import {
  getProducts,
  getProductBySlug,
  getFeaturedProducts,
  getTrendingProducts,
  getRelatedProducts,
  getAutocomplete,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../server/src/controllers/productController';
import { db } from '../server/src/db/database';

function mockRes() {
  const res: Partial<Response> & { statusCode: number; body?: unknown } = { statusCode: 200 };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res as Response;
  });
  res.json = vi.fn((payload: unknown) => {
    res.body = payload;
    return res as Response;
  });
  return res as Response & { statusCode: number; body?: unknown };
}

describe('ProductController', () => {
  beforeEach(() => {
    db.reset();
    db.createCategory({ id: 'cat-1', name: 'Electronics', slug: 'electronics', description: 'Tech' });
    db.createBrand({ id: 'b-1', name: 'Quantum', slug: 'quantum' });
  });

  it('handles full catalog CRUD and discovery endpoints', async () => {
    const createRes = mockRes();
    await createProduct(
      { body: { title: 'Quantum Watch Pro', basePrice: 299, categoryId: 'cat-1', brandId: 'b-1', isFeatured: true, isTrending: true } } as Request,
      createRes
    );
    expect(createRes.statusCode).toBe(201);
    const created = (createRes.body as { data: { id: string; slug: string } }).data;

    const listRes = mockRes();
    await getProducts({ query: { search: 'Quantum', page: '1', limit: '10' } } as unknown as Request, listRes);
    expect((listRes.body as { data: { total: number } }).data.total).toBe(1);

    const slugRes = mockRes();
    await getProductBySlug({ params: { slug: created.slug } } as unknown as Request, slugRes);
    expect((slugRes.body as { data: { id: string } }).data.id).toBe(created.id);

    const featRes = mockRes();
    await getFeaturedProducts({ query: {} } as Request, featRes);
    expect((featRes.body as { data: unknown[] }).data).toHaveLength(1);

    const trendRes = mockRes();
    await getTrendingProducts({ query: {} } as Request, trendRes);
    expect((trendRes.body as { data: unknown[] }).data).toHaveLength(1);

    const relRes = mockRes();
    await getRelatedProducts({ params: { id: created.id }, query: {} } as unknown as Request, relRes);
    expect((relRes.body as { data: unknown[] }).data).toHaveLength(0);

    const autoRes = mockRes();
    await getAutocomplete({ query: { q: 'Quan' } } as unknown as Request, autoRes);
    expect((autoRes.body as { data: unknown[] }).data).toHaveLength(1);

    const updRes = mockRes();
    await updateProduct({ params: { id: created.id }, body: { basePrice: 279 } } as unknown as Request, updRes);
    expect((updRes.body as { data: { basePrice: number } }).data.basePrice).toBe(279);

    const delRes = mockRes();
    await deleteProduct({ params: { id: created.id } } as unknown as Request, delRes);
    expect((delRes.body as { success: boolean }).success).toBe(true);
  });
});
