import { describe, expect, it } from 'vitest';
import {
  churnProbability,
  computeCategoryBreakdown,
  computeKPIs,
  estimateCLV,
  funnelConversion,
  generateSparklineData,
  topProductsByConversion,
  topProductsByRevenue,
  type DailyMetric,
  type ProductPerformance,
} from '../shared/utils/analyticsEngine';

describe('analyticsEngine (shared/utils/analyticsEngine)', () => {
  const dailyMetrics: DailyMetric[] = [
    {
      date: '2026-01-01',
      revenue: 1000,
      orders: 10,
      customers: 10,
      sessions: 300,
      averageOrderValue: 100,
      unitsSold: 15,
      refunds: 50,
      newCustomers: 4,
      returningCustomers: 6,
      conversionRate: 0.03,
    },
    {
      date: '2026-01-02',
      revenue: 2000,
      orders: 20,
      customers: 18,
      sessions: 500,
      averageOrderValue: 100,
      unitsSold: 25,
      refunds: 0,
      newCustomers: 8,
      returningCustomers: 10,
      conversionRate: 0.04,
    },
  ];

  const products: ProductPerformance[] = [
    {
      productId: 'p1',
      title: 'Mechanical Keyboard',
      sku: 'SKU-KB-1',
      revenue: 5000,
      unitsSold: 50,
      views: 1000,
      conversionRate: 0.05,
      rating: 4.8,
      returnRate: 0.01,
    },
    {
      productId: 'p2',
      title: 'Ceramic Mug',
      sku: 'SKU-MG-2',
      revenue: 1200,
      unitsSold: 60,
      views: 400,
      conversionRate: 0.15,
      rating: 4.6,
      returnRate: 0.02,
    },
    {
      productId: 'p3',
      title: 'Low-traffic Item',
      sku: 'SKU-LT-3',
      revenue: 300,
      unitsSold: 10,
      views: 20,
      conversionRate: 0.5,
      rating: 4.2,
      returnRate: 0,
    },
  ];

  it('computes KPIs and sparkline series from daily metrics', () => {
    const kpis = computeKPIs(dailyMetrics);
    expect(kpis.totalRevenue).toBe(3000);
    expect(kpis.totalOrders).toBe(30);
    expect(kpis.totalCustomers).toBe(28);
    expect(kpis.avgOrderValue).toBeCloseTo(100, 2);

    const spark = generateSparklineData(dailyMetrics, 'revenue', 7);
    expect(spark).toHaveLength(2);
    expect(spark[0]).toBe(1000);
    expect(spark[1]).toBe(2000);
  });

  it('computes category breakdown and ranks top products by revenue and conversion', () => {
    const breakdown = computeCategoryBreakdown(products, {
      p1: 'Electronics',
      p2: 'Home & Kitchen',
      p3: 'Home & Kitchen',
    });
    expect(breakdown.length).toBe(2);
    expect(breakdown[0].revenue).toBeGreaterThanOrEqual(breakdown[1].revenue);

    const byRev = topProductsByRevenue(products, 2);
    expect(byRev.map((p) => p.productId)).toEqual(['p1', 'p2']);

    const byConv = topProductsByConversion(products, 100, 2);
    expect(byConv.map((p) => p.productId)).toEqual(['p2', 'p1']);
  });

  it('estimates CLV, churn probability, and conversion funnel step drop-offs', () => {
    const clv = estimateCLV(100, 4, 3, 0.3);
    expect(clv).toBeCloseTo(360, 2);

    const lowChurn = churnProbability(10, 30, 5);
    const highChurn = churnProbability(120, 30, 1);
    expect(highChurn).toBeGreaterThan(lowChurn);
    expect(lowChurn).toBeGreaterThanOrEqual(0);
    expect(highChurn).toBeLessThanOrEqual(1);

    const funnel = funnelConversion([
      { name: 'Visits', count: 1000 },
      { name: 'Add to Cart', count: 250 },
      { name: 'Checkout', count: 100 },
      { name: 'Purchase', count: 50 },
    ]);
    expect(funnel).toHaveLength(4);
    expect(funnel[0].conversionFromPrev).toBe(100);
    expect(funnel[1].conversionFromPrev).toBe(25);
    expect(funnel[3].overallConversion).toBe(5);
  });
});
