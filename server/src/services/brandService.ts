import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/database';
import { Brand } from '../../../shared/types/product';
import { FormattingUtils } from '../../../shared/utils/formatting';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export class BrandService {
  public static getAllBrands(): Brand[] {
    return db.getBrands();
  }

  public static getBrandById(idOrSlug: string): Brand {
    const brand = db.getBrands().find((b) => b.id === idOrSlug || b.slug === idOrSlug);
    if (!brand) throw new NotFoundError('Brand', idOrSlug);
    return brand;
  }

  public static createBrand(data: Partial<Brand>): Brand {
    if (!data.name || data.name.trim().length < 2) {
      throw new ValidationError('Brand name must be at least 2 characters.');
    }
    const slug = data.slug ? FormattingUtils.slugify(data.slug) : FormattingUtils.slugify(data.name);
    const brand: Brand = {
      id: `b-${uuidv4().slice(0, 8)}`,
      name: data.name.trim(),
      slug,
      description: data.description?.trim() || '',
      logoUrl: data.logoUrl,
      bannerUrl: data.bannerUrl,
      websiteUrl: data.websiteUrl,
      isFeatured: data.isFeatured ?? true,
    };
    return db.createBrand(brand);
  }

  public static updateBrand(id: string, patch: Partial<Brand>): Brand {
    const existing = db.getBrandById(id);
    if (!existing) throw new NotFoundError('Brand', id);
    const updated: Brand = {
      ...existing,
      ...patch,
      slug: patch.name ? FormattingUtils.slugify(patch.name) : existing.slug,
    };
    return db.createBrand(updated);
  }

  public static deleteBrand(id: string): void {
    if (!db.deleteBrand(id)) {
      throw new NotFoundError('Brand', id);
    }
  }
}
