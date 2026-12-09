import { describe, it, expect, beforeEach } from 'vitest';
import { ProductService } from '../server/src/services/productService';
import { db } from '../server/src/db/database';
import { NotFoundError, ValidationError } from '../shared/errors/AppError';

describe('ProductService', () => {
  beforeEach(() => {
    db.reset();
    db.createCategory({
      id: 'cat-el',
      name: 'Electronics',
      slug: 'electronics',
      description: 'Tech',
    });
    db.createBrand({ id: 'b-apex', name: 'Apex Audio', slug: 'apex-audio' });
  });

  it('creates, queries with BM25 relevance, updates, and deletes products', () => {
    const p1 = ProductService.createProduct({
      title: 'Apex Studio Headphones',
      basePrice: 199.99,
      compareAtPrice: 249.99,
      categoryId: 'cat-el',
      brandId: 'b-apex',
      tags: ['audio', 'wireless'],
      isFeatured: true,
    });
    const p2 = ProductService.createProduct({
      title: 'Apex Travel Earbuds',
      basePrice: 89.99,
      categoryId: 'cat-el',
      brandId: 'b-apex',
      tags: ['audio'],
    });

    expect(p1.discountPercentage).toBe(20);
    expect(ProductService.getProductBySlug(p1.slug).id).toBe(p1.id);

    const searchResult = ProductService.getProducts({ search: 'headphone', page: 1, limit: 10 });
    expect(searchResult.total).toBe(1);
    expect(searchResult.products[0].id).toBe(p1.id);

    const related = ProductService.getRelatedProducts(p1.id);
    expect(related.map((r) => r.id)).toContain(p2.id);

    const autocomplete = ProductService.getAutocompleteSuggestions('Apex');
    expect(autocomplete.length).toBe(2);

    const updated = ProductService.updateProduct(p1.id, { basePrice: 179.99 });
    expect(updated.basePrice).toBe(179.99);

    ProductService.deleteProduct(p2.id);
    expect(() => ProductService.getProductBySlug(p2.slug)).toThrow(NotFoundError);
  });

  it('validates product creation payloads', () => {
    expect(() =>
      ProductService.createProduct({ title: 'A', basePrice: 10, categoryId: 'cat-el' })
    ).toThrow(ValidationError);
    expect(() =>
      ProductService.createProduct({ title: 'Valid Title', basePrice: -5, categoryId: 'cat-el' })
    ).toThrow(ValidationError);
  });
});
