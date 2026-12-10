import { v4 as uuidv4 } from 'uuid';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export type NotificationCategory = 'order' | 'loyalty' | 'support' | 'inventory' | 'promo';

export interface AppNotification {
  id: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export class NotificationService {
  private static notifications: Map<string, AppNotification> = new Map();

  public static reset(): void {
    this.notifications.clear();
  }

  public static push(params: {
    userId: string;
    category: NotificationCategory;
    title: string;
    message: string;
    link?: string;
  }): AppNotification {
    if (!params.userId || !params.title?.trim() || !params.message?.trim()) {
      throw new ValidationError('userId, title, and message are required for notifications.');
    }

    const item: AppNotification = {
      id: `ntf-${uuidv4().slice(0, 8)}`,
      userId: params.userId,
      category: params.category,
      title: params.title.trim(),
      message: params.message.trim(),
      link: params.link,
      read: false,
      createdAt: new Date().toISOString(),
    };

    this.notifications.set(item.id, item);
    return item;
  }

  public static listForUser(userId: string, unreadOnly: boolean = false): AppNotification[] {
    return Array.from(this.notifications.values())
      .filter((n) => n.userId === userId && (!unreadOnly || !n.read))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public static getUnreadCount(userId: string): number {
    return this.listForUser(userId, true).length;
  }

  public static markRead(notificationId: string, userId: string): AppNotification {
    const item = this.notifications.get(notificationId);
    if (!item || item.userId !== userId) {
      throw new NotFoundError('Notification', notificationId);
    }
    const updated = { ...item, read: true };
    this.notifications.set(item.id, updated);
    return updated;
  }

  public static markAllRead(userId: string): number {
    let count = 0;
    for (const [id, n] of this.notifications.entries()) {
      if (n.userId === userId && !n.read) {
        this.notifications.set(id, { ...n, read: true });
        count += 1;
      }
    }
    return count;
  }
}
