import { Response } from 'express';
import { NotificationService } from '../services/notificationService';
import { AuthenticatedRequest } from '../middleware/auth';
import { UnauthorizedError } from '../../../shared/errors/AppError';

export async function listNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const unreadOnly = req.query.unreadOnly === 'true';
  const items = NotificationService.listForUser(req.user.id, unreadOnly);
  res.json({
    success: true,
    data: items,
    unreadCount: NotificationService.getUnreadCount(req.user.id),
  });
}

export async function markNotificationRead(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const updated = NotificationService.markRead(String(req.params.id), req.user.id);
  res.json({ success: true, data: updated });
}

export async function markAllNotificationsRead(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) throw new UnauthorizedError('Authentication required.');
  const marked = NotificationService.markAllRead(req.user.id);
  res.json({ success: true, data: { markedCount: marked } });
}
