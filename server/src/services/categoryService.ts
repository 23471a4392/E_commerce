import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database';
import { Category } from '../../../shared/types/product';
import { FormattingUtils } from '../../../shared/utils/formatting';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class CategoryService {
  public static getAllCategories(): Category[] {
    const products = db.getAllProducts();
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.categoryId, (counts.get(p.categoryId) || 0) + 1);
    }

    return db
      .getCategories()
      .map((cat) => ({
        ...cat,
        productCount: counts.get(cat.id) ?? cat.productCount ?? 0,
      }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  }

  public static getCategoryById(idOrSlug: string): Category {
    const category = this.getAllCategories().find(
      (c) => c.id === idOrSlug || c.slug === idOrSlug
    );
    if (!category) throw new NotFoundError('Category', idOrSlug);
    return category;
  }

  public static createCategory(data: Partial<Category>): Category {
    if (!data.name || data.name.trim().length < 2) {
      throw new ValidationError('Category name must be at least 2 characters.');
    }
    const slug = data.slug ? FormattingUtils.slugify(data.slug) : FormattingUtils.slugify(data.name);
    const created: Category = {
      id: `cat-${uuidv4().slice(0, 8)}`,
      name: data.name.trim(),
      slug,
      description: data.description?.trim() || '',
      parentId: data.parentId || null,
      imageUrl: data.imageUrl,
      bannerUrl: data.bannerUrl,
      metaTitle: data.metaTitle || data.name.trim(),
      metaDescription: data.metaDescription || data.description?.trim(),
      productCount: 0,
      isFeatured: data.isFeatured ?? true,
      sortOrder: data.sortOrder ?? db.getCategories().length + 1,
    };
    return db.createCategory(created);
  }

  public static updateCategory(id: string, patch: Partial<Category>): Category {
    const existing = db.getCategoryById(id);
    if (!existing) throw new NotFoundError('Category', id);
    const updated: Category = {
      ...existing,
      ...patch,
      slug: patch.name ? FormattingUtils.slugify(patch.name) : existing.slug,
    };
    return db.createCategory(updated);
  }

  public static deleteCategory(id: string): void {
    if (!db.deleteCategory(id)) {
      throw new NotFoundError('Category', id);
    }
  }
}
