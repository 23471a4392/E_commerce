import type {
  InventoryItem,
  LoyaltyAccount,
  LoyaltyTransaction,
  Order,
  OrderStatus,
  PaymentIntent,
  Product,
  RefundRequest,
  RewardRedemptionOption,
  SupportTicket,
  User,
  VendorStore,
  Warehouse,
} from '../../../shared/types';
import { apiClient } from './apiClient';

export const enterpriseService = {
  // Admin Analytics & Exports
  getAnalytics(): Promise<Record<string, unknown>> {
    return apiClient.get<Record<string, unknown>>('/admin/analytics');
  },

  getAnalyticsRange(startDate?: string, endDate?: string): Promise<Record<string, unknown>> {
    return apiClient.get<Record<string, unknown>>('/admin/analytics/range', {
      params: { startDate, endDate },
    });
  },

  exportOrdersCsv(): Promise<string> {
    return apiClient.getText('/admin/export/orders.csv');
  },

  exportProductsCsv(): Promise<string> {
    return apiClient.getText('/admin/export/products.csv');
  },

  // Admin Catalog, Orders, Customers & Coupons
  listAdminOrders(status?: OrderStatus): Promise<Order[]> {
    return apiClient.get<Order[]>('/admin/orders', { params: { status } });
  },

  updateOrderStatus(orderId: string, status: OrderStatus, trackingNumber?: string): Promise<Order> {
    return apiClient.put<Order>(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
      status,
      trackingNumber,
    });
  },

  listCustomers(): Promise<User[]> {
    return apiClient.get<User[]>('/admin/customers');
  },

  listCoupons(): Promise<Record<string, unknown>[]> {
    return apiClient.get<Record<string, unknown>[]>('/admin/coupons');
  },

  createCoupon(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    return apiClient.post<Record<string, unknown>>('/admin/coupons', payload);
  },

  deleteCoupon(code: string): Promise<{ success: boolean }> {
    return apiClient.delete<{ success: boolean }>(`/admin/coupons/${encodeURIComponent(code)}`);
  },

  createProduct(payload: Partial<Product>): Promise<Product> {
    return apiClient.post<Product>('/products', payload);
  },

  updateProduct(id: string, payload: Partial<Product>): Promise<Product> {
    return apiClient.put<Product>(`/products/${encodeURIComponent(id)}`, payload);
  },

  deleteProduct(id: string): Promise<{ success: boolean }> {
    return apiClient.delete<{ success: boolean }>(`/products/${encodeURIComponent(id)}`);
  },

  // Inventory & Warehouses
  listWarehouses(): Promise<Warehouse[]> {
    return apiClient.get<Warehouse[]>('/inventory/warehouses');
  },

  listInventoryItems(): Promise<InventoryItem[]> {
    return apiClient.get<InventoryItem[]>('/inventory/items');
  },

  listLowStockItems(): Promise<InventoryItem[]> {
    return apiClient.get<InventoryItem[]>('/inventory/low-stock');
  },

  adjustInventory(itemId: string, quantityChange: number, notes: string): Promise<InventoryItem> {
    return apiClient.post<InventoryItem>(`/inventory/items/${encodeURIComponent(itemId)}/adjust`, {
      quantityChange,
      type: 'manual_adjustment',
      notes,
    });
  },

  // Loyalty
  getLoyaltyAccount(): Promise<LoyaltyAccount> {
    return apiClient.get<LoyaltyAccount>('/loyalty/account');
  },

  getLoyaltyHistory(): Promise<LoyaltyTransaction[]> {
    return apiClient.get<LoyaltyTransaction[]>('/loyalty/history');
  },

  getRewardOptions(): Promise<RewardRedemptionOption[]> {
    return apiClient.get<RewardRedemptionOption[]>('/loyalty/rewards');
  },

  redeemReward(rewardId: string): Promise<Record<string, unknown>> {
    return apiClient.post<Record<string, unknown>>('/loyalty/redeem', { rewardId });
  },

  // Payments & Refunds
  createPaymentIntent(payload: {
    amount: number;
    currency?: string;
    method: string;
    orderId?: string;
  }): Promise<PaymentIntent> {
    return apiClient.post<PaymentIntent>('/payments/intents', payload);
  },

  confirmPaymentIntent(intentId: string, payload?: { cardNumber?: string }): Promise<PaymentIntent> {
    return apiClient.post<PaymentIntent>(
      `/payments/intents/${encodeURIComponent(intentId)}/confirm`,
      payload || {}
    );
  },

  requestRefund(orderId: string, reason: string, amount?: number): Promise<RefundRequest> {
    return apiClient.post<RefundRequest>('/payments/refunds', { orderId, reason, amount });
  },

  // Support Tickets
  listSupportTickets(): Promise<SupportTicket[]> {
    return apiClient.get<SupportTicket[]>('/support/tickets');
  },

  createSupportTicket(payload: {
    subject: string;
    category: string;
    priority?: string;
    message: string;
    orderId?: string;
  }): Promise<SupportTicket> {
    return apiClient.post<SupportTicket>('/support/tickets', payload);
  },

  addTicketMessage(ticketId: string, message: string): Promise<SupportTicket> {
    return apiClient.post<SupportTicket>(
      `/support/tickets/${encodeURIComponent(ticketId)}/messages`,
      { message }
    );
  },

  // Vendors & Notifications
  listVendors(): Promise<VendorStore[]> {
    return apiClient.get<VendorStore[]>('/vendors');
  },

  getVendorBySlug(slug: string): Promise<VendorStore> {
    return apiClient.get<VendorStore>(`/vendors/${encodeURIComponent(slug)}`);
  },

  applyVendor(payload: {
    storeName: string;
    description: string;
    contactEmail: string;
  }): Promise<VendorStore> {
    return apiClient.post<VendorStore>('/vendors/apply', payload);
  },

  listNotifications(): Promise<Record<string, unknown>[]> {
    return apiClient.get<Record<string, unknown>[]>('/notifications');
  },

  markNotificationRead(id: string): Promise<void> {
    return apiClient.post<void>(`/notifications/${encodeURIComponent(id)}/read`);
  },
};
