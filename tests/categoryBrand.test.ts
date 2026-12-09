import { describe, it, expect, beforeEach } from 'vitest';
import { CategoryService } from '../server/src/services/categoryService';
import { BrandService } from '../server/src/services/brandService';
import { db } from '../server/src/db/database';
import { NotFoundError, ValidationError } from '../shared/errors/AppError';

describe('CategoryService and BrandService', () => {
  beforeEach(() => {
    db.reset();
  });

  it('creates, updates, counts products, and deletes categories', () => {
    const cat = CategoryService.createCategory({ name: 'Smart Home', description: 'IoT devices' });
    expect(cat.slug).toBe('smart-home');

    db.createProduct({
      id: 'p-1', slug: 'lamp', title: 'Lamp', description: '', basePrice: 50,
      categoryId: cat.id, categoryName: cat.name, brandId: 'b-1', brandName: 'Lumina',
      images: [], thumbnail: '', rating: 5, reviewCount: 0, inStock: true, stockQuantity: 5,
      tags: [], variants: [], attributes: [], createdAt: '', updatedAt: '',
    });

    const fetched = CategoryService.getCategoryById('smart-home');
    expect(fetched.productCount).toBe(1);

    const updated = CategoryService.updateCategory(cat.id, { name: 'Connected Home' });
    expect(updated.slug).toBe('connected-home');

    CategoryService.deleteCategory(cat.id);
    expect(() => CategoryService.getCategoryById(cat.id)).toThrow(NotFoundError);
  });

  it('validates and manages brands', () => {
    expect(() => BrandService.createBrand({ name: 'X' })).toThrow(ValidationError);

    const brand = BrandService.createBrand({ name: 'Nordic Craft' });
    expect(BrandService.getBrandById('nordic-craft').id).toBe(brand.id);

    const updated = BrandService.updateBrand(brand.id, { name: 'Nordic Studio' });
    expect(updated.slug).toBe('nordic-studio');

    BrandService.deleteBrand(brand.id);
    expect(() => BrandService.getBrandById(brand.id)).toThrow(NotFoundError);
  });
});
