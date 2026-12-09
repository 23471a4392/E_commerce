import { Request, Response } from 'express';
import { AdminService } from '../services/adminService';
import { OrderStatus } from '../../../shared/types/order';

export async function getDashboardAnalytics(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: AdminService.getDashboardAnalytics() });
}

export async function getAllOrdersAdmin(req: Request, res: Response): Promise<void> {
  const status = typeof req.query.status === 'string' && req.query.status !== 'all'
    ? (req.query.status as OrderStatus)
    : undefined;
  res.json({ success: true, data: AdminService.getAllOrders(status) });
}

export async function updateOrderStatusAdmin(req: Request, res: Response): Promise<void> {
  const { status, trackingNumber, carrier } = req.body || {};
  const updated = AdminService.updateOrderStatus(String(req.params.id), status, trackingNumber, carrier);
  res.json({ success: true, data: updated });
}

export async function getAllCustomersAdmin(_req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: AdminService.getAllCustomers() });
}

export async function getLowStockAlertsAdmin(req: Request, res: Response): Promise<void> {
  const threshold = req.query.threshold ? Number(req.query.threshold) : 15;
  res.json({ success: true, data: AdminService.getLowStockProducts(threshold) });
}
