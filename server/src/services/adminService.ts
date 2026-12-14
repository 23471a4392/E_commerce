import { db } from '../db/database';
import { Order, OrderStatus } from '../../../shared/types/order';
import { Product } from '../../../shared/types/product';
import { User } from '../../../shared/types/user';
import { isValidOrderTransition } from '../../../shared/constants';
import { NotFoundError, ValidationError } from '../../../shared/errors/AppError';

export interface CustomerSummary extends User {
  orderCount: number;
  totalSpent: number;
}

export class AdminService {
  public static getDashboardAnalytics() {
    const metrics = db.getDashboardMetrics();
    const monthlySales = db.getMonthlySalesData();
    const categoryRevenue = db.getCategoryRevenueData();
    const topProducts = db.getTopProducts(5);
    const lowStockProducts = this.getLowStockProducts(15);

    return {
      metrics,
      monthlySales,
      categoryRevenue,
      topProducts,
      lowStockCount: lowStockProducts.length,
      lowStockProducts: lowStockProducts.slice(0, 10),
    };
  }

  public static getAllOrders(statusFilter?: OrderStatus): Order[] {
    const orders = db.getAllOrders();
    return statusFilter ? orders.filter((o) => o.status === statusFilter) : orders;
  }

  public static updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    trackingNumber?: string,
    carrier?: string
  ): Order {
    if (!status) throw new ValidationError('Order status is required.');
    const existing = db.getOrderById(orderId);
    if (!existing) throw new NotFoundError('Order', orderId);

    if (!isValidOrderTransition(existing.status, status)) {
      throw new ValidationError(`Invalid order transition from '${existing.status}' to '${status}'.`);
    }

    return db.updateOrderStatus(orderId, status, trackingNumber, carrier)!;
  }

  public static getAllCustomers(): CustomerSummary[] {
    const orders = db.getAllOrders();
    const spendByUser = new Map<string, { count: number; total: number }>();

    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      const entry = spendByUser.get(order.userId) || { count: 0, total: 0 };
      entry.count += 1;
      entry.total += order.totalAmount;
      spendByUser.set(order.userId, entry);
    }

    return db.getAllUsers().map((u) => {
      const stats = spendByUser.get(u.id) || { count: 0, total: 0 };
      return {
        ...u,
        orderCount: stats.count,
        totalSpent: parseFloat(stats.total.toFixed(2)),
      };
    });
  }

  public static getLowStockProducts(threshold: number = 15): Product[] {
    return db
      .getAllProducts()
      .filter((p) => p.stockQuantity <= (p.lowStockAlert ?? threshold))
      .sort((a, b) => a.stockQuantity - b.stockQuantity);
  }

  public static getAnalyticsByDateRange(fromIso?: string, toIso?: string) {
    const fromTime = fromIso ? new Date(fromIso).getTime() : -Infinity;
    const toTime = toIso ? new Date(toIso).getTime() : Infinity;
    if (Number.isNaN(fromTime) || Number.isNaN(toTime)) {
      throw new ValidationError('Invalid ISO date range parameters.');
    }

    const orders = db.getAllOrders().filter((o) => {
      if (o.status === 'cancelled' || o.status === 'refunded') return false;
      const t = new Date(o.createdAt).getTime();
      return t >= fromTime && t <= toTime;
    });

    const revenue = orders.reduce((s, o) => s + o.totalAmount, 0);
    const count = orders.length;
    return {
      from: fromIso || null,
      to: toIso || null,
      totalOrders: count,
      totalRevenue: parseFloat(revenue.toFixed(2)),
      averageOrderValue: count > 0 ? parseFloat((revenue / count).toFixed(2)) : 0,
    };
  }

  private static escapeCsvCell(value: unknown): string {
    let str = String(value ?? '');
    if (/^[=+\-@]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  public static exportOrdersCsv(): string {
    const header = ['OrderNumber', 'CustomerName', 'CustomerEmail', 'Status', 'Subtotal', 'Discount', 'Tax', 'Shipping', 'Total', 'CreatedAt'];
    const rows = db.getAllOrders().map((o) =>
      [
        o.orderNumber,
        o.customerName,
        o.customerEmail,
        o.status,
        o.subtotal.toFixed(2),
        o.discountAmount.toFixed(2),
        o.taxAmount.toFixed(2),
        o.shippingFee.toFixed(2),
        o.totalAmount.toFixed(2),
        o.createdAt,
      ]
        .map((c) => this.escapeCsvCell(c))
        .join(',')
    );
    return [header.join(','), ...rows].join('\n');
  }

  public static exportProductsCsv(): string {
    const header = ['ID', 'Slug', 'Title', 'Category', 'Brand', 'Price', 'Stock', 'Rating'];
    const rows = db.getAllProducts().map((p) =>
      [p.id, p.slug, p.title, p.categoryName, p.brandName, p.basePrice.toFixed(2), p.stockQuantity, p.rating]
        .map((c) => this.escapeCsvCell(c))
        .join(',')
    );
    return [header.join(','), ...rows].join('\n');
  }
}
