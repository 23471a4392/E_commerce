import { Response } from 'express';
import { VendorService } from '../services/vendorService';
import { AuthenticatedRequest } from '../middleware/auth';
import { UnauthorizedError } from '../../../shared/errors/AppError';

export async function listPublicStores(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ success: true, data: VendorService.getPublicStores() });
}

export async function getStoreBySlug(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ success: true, data: VendorService.getStoreBySlug(String(req.params.slug)) });
}

export async function applyVendor(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const vendor = VendorService.applyForVendorAccount({
    ...(req.body || {}),
    userId: req.user.id,
    contactEmail: req.body?.contactEmail || req.user.email,
  });
  res.status(201).json({ success: true, data: vendor });
}

export async function listAllVendorsAdmin(_req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ success: true, data: VendorService.getAllVendors() });
}

export async function updateVendorStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const updated = VendorService.updateVendorStatus(String(req.params.id), req.body?.status);
  res.json({ success: true, data: updated });
}

export async function issueVendorPayout(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { grossSales, orderCount } = req.body || {};
  const payout = VendorService.issuePayout(
    String(req.params.id),
    Number(grossSales || 0),
    Number(orderCount || 1)
  );
  res.status(201).json({ success: true, data: payout });
}

export async function listVendorPayouts(req: AuthenticatedRequest, res: Response): Promise<void> {
  const payouts = VendorService.getPayouts(String(req.params.id));
  res.json({ success: true, data: payouts });
}
