import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Response } from 'express';
import { NotificationService } from '../server/src/services/notificationService';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../server/src/controllers/notificationController';
import { AuthenticatedRequest } from '../server/src/middleware/auth';
import { NotFoundError } from '../shared/errors/AppError';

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

describe('NotificationService & Controller', () => {
  beforeEach(() => {
    NotificationService.reset();
  });

  it('pushes notifications, counts unread, and marks individual or all as read', async () => {
    const user = { id: 'u-1', email: 'a@b.com', name: 'Alex', role: 'customer' as const, addresses: [], wishlistProductIds: [], createdAt: '' };
    const n1 = NotificationService.push({
      userId: 'u-1', category: 'order', title: 'Order Shipped', message: 'Your order is on the way.', link: '/orders/OPP-1',
    });
    NotificationService.push({
      userId: 'u-1', category: 'loyalty', title: 'Silver Tier Unlocked', message: 'You reached Silver tier!',
    });

    const listRes = mockRes();
    await listNotifications({ user, query: {} } as unknown as AuthenticatedRequest, listRes);
    expect((listRes.body as { unreadCount: number }).unreadCount).toBe(2);

    const readRes = mockRes();
    await markNotificationRead({ user, params: { id: n1.id } } as unknown as AuthenticatedRequest, readRes);
    expect((readRes.body as { data: { read: boolean } }).data.read).toBe(true);
    expect(NotificationService.getUnreadCount('u-1')).toBe(1);

    const allRes = mockRes();
    await markAllNotificationsRead({ user } as unknown as AuthenticatedRequest, allRes);
    expect((allRes.body as { data: { markedCount: number } }).data.markedCount).toBe(1);
    expect(NotificationService.getUnreadCount('u-1')).toBe(0);

    expect(() => NotificationService.markRead(n1.id, 'other-user')).toThrow(NotFoundError);
  });
});
