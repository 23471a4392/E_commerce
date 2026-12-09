import {
  Product,
  Category,
  Brand,
  ProductReview,
  ProductFilterQuery,
  PaginatedProducts,
} from '../../../shared/types/product';
import { User } from '../../../shared/types/user';
import { Order, OrderStatus } from '../../../shared/types/order';
import { DiscountCoupon } from '../../../shared/types/cart';
import {
  DashboardMetrics,
  MonthlySalesData,
  CategoryRevenueData,
  TopProductMetric,
} from '../../../shared/types/analytics';
import { InsufficientStockError } from '../../../shared/errors/AppError';

export class InMemoryDatabase {
  public products: Map<string, Product> = new Map();
  public categories: Map<string, Category> = new Map();
  public brands: Map<string, Brand> = new Map();
  public users: Map<string, User> = new Map();
  public userPasswords: Map<string, string> = new Map();
  public orders: Map<string, Order> = new Map();
  public reviews: Map<string, ProductReview> = new Map();
  public coupons: Map<string, DiscountCoupon> = new Map();

  private slugToProductId: Map<string, string> = new Map();
  private emailToUserId: Map<string, string> = new Map();

  public reset(): void {
    this.products.clear();
    this.categories.clear();
    this.brands.clear();
    this.users.clear();
    this.userPasswords.clear();
    this.orders.clear();
    this.reviews.clear();
    this.coupons.clear();
    this.slugToProductId.clear();
    this.emailToUserId.clear();
  }

  // --- PRODUCTS ---
  public getAllProducts(): Product[] {
    return Array.from(this.products.values());
  }

  public getProductById(id: string): Product | undefined {
    return this.products.get(id);
  }

  public getProductBySlug(slug: string): Product | undefined {
    const id = this.slugToProductId.get(slug);
    return id ? this.products.get(id) : undefined;
  }

  public queryProducts(query: ProductFilterQuery): PaginatedProducts {
    let list = this.getAllProducts();

    if (query.search) {
      const q = query.search.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (query.categorySlug && query.categorySlug !== 'all') {
      const cat = this.getCategories().find(
        (c) => c.slug === query.categorySlug || c.id === query.categorySlug
      );
      if (cat) {
        list = list.filter((p) => p.categoryId === cat.id);
      } else {
        list = list.filter((p) => p.categorySlug === query.categorySlug);
      }
    }

    if (query.brandSlugs && query.brandSlugs.length > 0) {
      const brandIds = new Set(
        this.getBrands()
          .filter((b) => query.brandSlugs!.includes(b.slug) || query.brandSlugs!.includes(b.id))
          .map((b) => b.id)
      );
      list = list.filter((p) => brandIds.has(p.brandId));
    }

    if (query.vendorId) {
      list = list.filter((p) => p.vendorId === query.vendorId);
    }
    if (query.minPrice !== undefined) {
      list = list.filter((p) => p.basePrice >= query.minPrice!);
    }
    if (query.maxPrice !== undefined) {
      list = list.filter((p) => p.basePrice <= query.maxPrice!);
    }
    if (query.rating !== undefined && query.rating > 0) {
      list = list.filter((p) => p.rating >= query.rating!);
    }
    if (query.inStockOnly) {
      list = list.filter((p) => p.inStock && p.stockQuantity > 0);
    }
    if (query.isFeatured) {
      list = list.filter((p) => p.isFeatured);
    }
    if (query.isFlashDeal) {
      list = list.filter((p) => p.isFlashDeal);
    }
    if (query.isTrending) {
      list = list.filter((p) => p.isTrending);
    }

    switch (query.sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.basePrice - b.basePrice);
        break;
      case 'price-desc':
        list.sort((a, b) => b.basePrice - a.basePrice);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'discount':
        list.sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0));
        break;
      case 'popularity':
        list.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      case 'featured':
      default:
        list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
        break;
    }

    const allPrices = this.getAllProducts().map((p) => p.basePrice);
    const minPrice = allPrices.length > 0 ? Math.min(...allPrices) : 0;
    const maxPrice = allPrices.length > 0 ? Math.max(...allPrices) : 1000;

    const page = Math.max(1, query.page || 1);
    const limit = Math.max(1, Math.min(100, query.limit || 12));
    const total = list.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedItems = list.slice(startIndex, startIndex + limit);

    return {
      products: paginatedItems,
      total,
      page,
      limit,
      totalPages,
      availableCategories: this.getCategories(),
      availableBrands: this.getBrands(),
      priceRange: { min: minPrice, max: maxPrice },
    };
  }

  public createProduct(product: Product): Product {
    this.products.set(product.id, product);
    this.slugToProductId.set(product.slug, product.id);
    return product;
  }

  public updateProduct(id: string, patch: Partial<Product>): Product | undefined {
    const existing = this.products.get(id);
    if (!existing) return undefined;
    if (patch.slug && patch.slug !== existing.slug) {
      this.slugToProductId.delete(existing.slug);
      this.slugToProductId.set(patch.slug, id);
    }
    const updated: Product = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.products.set(id, updated);
    return updated;
  }

  public deleteProduct(id: string): boolean {
    const existing = this.products.get(id);
    if (!existing) return false;
    this.slugToProductId.delete(existing.slug);
    return this.products.delete(id);
  }

  // --- CATEGORIES & BRANDS ---
  public getCategories(): Category[] {
    return Array.from(this.categories.values());
  }

  public getCategoryById(id: string): Category | undefined {
    return this.categories.get(id);
  }

  public createCategory(category: Category): Category {
    this.categories.set(category.id, category);
    return category;
  }

  public deleteCategory(id: string): boolean {
    return this.categories.delete(id);
  }

  public getBrands(): Brand[] {
    return Array.from(this.brands.values());
  }

  public getBrandById(id: string): Brand | undefined {
    return this.brands.get(id);
  }

  public createBrand(brand: Brand): Brand {
    this.brands.set(brand.id, brand);
    return brand;
  }

  public deleteBrand(id: string): boolean {
    return this.brands.delete(id);
  }

  // --- USERS & AUTH ---
  public getUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  public getUserByEmail(email: string): User | undefined {
    const id = this.emailToUserId.get(email.toLowerCase().trim());
    return id ? this.users.get(id) : undefined;
  }

  public createUser(user: User, passwordHash: string): User {
    const normalizedEmail = user.email.toLowerCase().trim();
    this.users.set(user.id, user);
    this.emailToUserId.set(normalizedEmail, user.id);
    this.userPasswords.set(normalizedEmail, passwordHash);
    return user;
  }

  public getUserPasswordHash(email: string): string | undefined {
    return this.userPasswords.get(email.toLowerCase().trim());
  }

  public updateUser(id: string, patch: Partial<User>): User | undefined {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated: User = { ...user, ...patch };
    this.users.set(id, updated);
    return updated;
  }

  public getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  // --- REVIEWS ---
  public getReviewsByProduct(productId: string): ProductReview[] {
    return Array.from(this.reviews.values())
      .filter((r) => r.productId === productId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getReviewById(id: string): ProductReview | undefined {
    return this.reviews.get(id);
  }

  public addReview(review: ProductReview): ProductReview {
    this.reviews.set(review.id, review);
    const prodReviews = this.getReviewsByProduct(review.productId);
    if (prodReviews.length > 0) {
      const avgRating = prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length;
      this.updateProduct(review.productId, {
        rating: parseFloat(avgRating.toFixed(1)),
        reviewCount: prodReviews.length,
      });
    }
    return review;
  }

  public updateReview(id: string, patch: Partial<ProductReview>): ProductReview | undefined {
    const existing = this.reviews.get(id);
    if (!existing) return undefined;
    const updated: ProductReview = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    this.reviews.set(id, updated);
    return updated;
  }

  public deleteReview(id: string): boolean {
    const existing = this.reviews.get(id);
    if (!existing) return false;
    const removed = this.reviews.delete(id);
    const prodReviews = this.getReviewsByProduct(existing.productId);
    const avg = prodReviews.length > 0
      ? parseFloat((prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length).toFixed(1))
      : 0;
    this.updateProduct(existing.productId, { rating: avg, reviewCount: prodReviews.length });
    return removed;
  }

  // --- COUPONS ---
  public getCoupon(code: string): DiscountCoupon | undefined {
    return this.coupons.get(code.toUpperCase().trim());
  }

  public getAllCoupons(): DiscountCoupon[] {
    return Array.from(this.coupons.values());
  }

  public createCoupon(coupon: DiscountCoupon): DiscountCoupon {
    const normalized: DiscountCoupon = { ...coupon, code: coupon.code.toUpperCase().trim() };
    this.coupons.set(normalized.code, normalized);
    return normalized;
  }

  public deleteCoupon(code: string): boolean {
    return this.coupons.delete(code.toUpperCase().trim());
  }

  // --- ORDERS ---
  public createOrder(order: Order, enforceStock: boolean = false): Order {
    if (enforceStock) {
      for (const item of order.items) {
        const product = this.products.get(item.productId);
        if (product && product.stockQuantity < item.quantity) {
          throw new InsufficientStockError(product.title, product.stockQuantity, item.quantity);
        }
      }
    }

    this.orders.set(order.id, order);

    for (const item of order.items) {
      const product = this.products.get(item.productId);
      if (product) {
        const newStock = Math.max(0, product.stockQuantity - item.quantity);
        this.updateProduct(product.id, {
          stockQuantity: newStock,
          inStock: newStock > 0,
        });
      }
    }

    return order;
  }

  public getOrderById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  public getOrderByNumber(orderNumber: string): Order | undefined {
    return Array.from(this.orders.values()).find((o) => o.orderNumber === orderNumber);
  }

  public getOrdersByUser(userId: string): Order[] {
    return Array.from(this.orders.values())
      .filter((o) => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getAllOrders(): Order[] {
    return Array.from(this.orders.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    trackingNumber?: string,
    carrier?: string
  ): Order | undefined {
    const order = this.orders.get(orderId);
    if (!order) return undefined;
    const updated: Order = {
      ...order,
      status,
      trackingNumber: trackingNumber ?? order.trackingNumber,
      carrier: carrier ?? order.carrier,
      updatedAt: new Date().toISOString(),
    };
    this.orders.set(orderId, updated);
    return updated;
  }

  // --- ANALYTICS ---
  public getDashboardMetrics(): DashboardMetrics {
    const orders = this.getAllOrders().filter((o) => o.status !== 'cancelled' && o.status !== 'refunded');
    const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrders = orders.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const totalCustomers = this.getAllUsers().filter((u) => u.role === 'customer').length || this.users.size;

    return {
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      revenueGrowthPercent: 18.4,
      totalOrders,
      ordersGrowthPercent: 12.1,
      averageOrderValue: parseFloat(averageOrderValue.toFixed(2)),
      aovGrowthPercent: 5.6,
      totalCustomers,
      customersGrowthPercent: 24.3,
    };
  }

  public getMonthlySalesData(): MonthlySalesData[] {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const buckets = new Map<string, { revenue: number; orders: number; sortKey: number }>();

    for (const order of this.orders.values()) {
      if (order.status === 'cancelled') continue;
      const d = new Date(order.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const monthLabel = `${monthNames[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
      const sortKey = d.getUTCFullYear() * 12 + d.getUTCMonth();
      const existing = buckets.get(monthLabel) || { revenue: 0, orders: 0, sortKey };
      existing.revenue += order.totalAmount;
      existing.orders += 1;
      buckets.set(monthLabel, existing);
    }

    if (buckets.size === 0) {
      return monthNames.slice(0, 6).map((month) => ({ month, revenue: 0, orders: 0 }));
    }

    return Array.from(buckets.entries())
      .sort((a, b) => a[1].sortKey - b[1].sortKey)
      .slice(-8)
      .map(([month, data]) => ({
        month: month.split(' ')[0],
        revenue: parseFloat(data.revenue.toFixed(2)),
        orders: data.orders,
      }));
  }

  public getCategoryRevenueData(): CategoryRevenueData[] {
    const revenueByCategory = new Map<string, number>();
    let total = 0;

    for (const order of this.orders.values()) {
      if (order.status === 'cancelled') continue;
      for (const item of order.items) {
        const prod = this.products.get(item.productId);
        const catName = prod?.categoryName || 'Uncategorized';
        revenueByCategory.set(catName, (revenueByCategory.get(catName) || 0) + item.totalPrice);
        total += item.totalPrice;
      }
    }

    return Array.from(revenueByCategory.entries())
      .map(([categoryName, revenue]) => ({
        categoryName,
        revenue: parseFloat(revenue.toFixed(2)),
        percentage: total > 0 ? Math.round((revenue / total) * 100) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }

  public getTopProducts(limit: number = 5): TopProductMetric[] {
    const salesByProduct = new Map<string, { units: number; revenue: number }>();

    for (const order of this.orders.values()) {
      if (order.status === 'cancelled') continue;
      for (const item of order.items) {
        const entry = salesByProduct.get(item.productId) || { units: 0, revenue: 0 };
        entry.units += item.quantity;
        entry.revenue += item.totalPrice;
        salesByProduct.set(item.productId, entry);
      }
    }

    return Array.from(salesByProduct.entries())
      .map(([productId, stats]) => {
        const product = this.products.get(productId);
        if (!product) return null;
        return {
          id: product.id,
          title: product.title,
          thumbnail: product.thumbnail,
          categoryName: product.categoryName,
          price: product.basePrice,
          totalUnitsSold: stats.units,
          totalRevenue: parseFloat(stats.revenue.toFixed(2)),
          stockQuantity: product.stockQuantity,
        };
      })
      .filter((x): x is TopProductMetric => x !== null)
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, limit);
  }
}

export const db = new InMemoryDatabase();
