import { Request, Response } from 'express';
import { CategoryService } from '../services/categoryService';
import { BrandService } from '../services/brandService';

export async function getCategories(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: CategoryService.getAllCategories() });
}

export async function getCategoryById(req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: CategoryService.getCategoryById(String(req.params.id)) });
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  const created = CategoryService.createCategory(req.body || {});
  res.status(201).json({ success: true, data: created });
}

export async function getBrands(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: BrandService.getAllBrands() });
}

export async function createBrand(req: Request, res: Response): Promise<void> {
  const created = BrandService.createBrand(req.body || {});
  res.status(201).json({ success: true, data: created });
}
