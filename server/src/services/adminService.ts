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
}
