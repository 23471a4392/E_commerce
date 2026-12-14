import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type {
  CategoryRevenueData,
  DashboardMetrics,
  MonthlySalesData,
  Product,
  TopProductMetric,
} from '../../../../shared/types';
import { useToast } from '../../context';
import { enterpriseService } from '../../services';
import { Badge, Button, Skeleton } from '../ui';
import { KpiCards } from './KpiCards';
import { SalesCharts } from './SalesCharts';

interface AnalyticsPayload {
  metrics: DashboardMetrics;
  monthlySales: MonthlySalesData[];
  categoryRevenue: CategoryRevenueData[];
  topProducts: TopProductMetric[];
  lowStockCount?: number;
  lowStockProducts?: Product[];
}

export function Dashboard(): React.ReactElement {
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const { error } = useToast();

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const data = (await enterpriseService.getAnalytics()) as unknown as AnalyticsPayload;
      setAnalytics(data);
    } catch (err) {
      error('Analytics failed to load', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading || !analytics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Executive Telemetry</h2>
          <p className="text-xs text-gray-500">
            Live revenue velocity, department share, and inventory thresholds.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAnalytics}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <KpiCards metrics={analytics.metrics} />

      <SalesCharts
        monthlySales={analytics.monthlySales}
        categoryRevenue={analytics.categoryRevenue}
        topProducts={analytics.topProducts}
      />

      {analytics.lowStockProducts && analytics.lowStockProducts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>Low Stock Alerts ({analytics.lowStockCount ?? analytics.lowStockProducts.length})</span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {analytics.lowStockProducts.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-xs"
              >
                <span className="font-semibold text-gray-900 truncate mr-2">{item.title}</span>
                <Badge variant="warning">{item.stockQuantity} left</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
