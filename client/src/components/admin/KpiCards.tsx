import React from 'react';
import { ArrowDownRight, ArrowUpRight, DollarSign, ShoppingCart, TrendingUp, Users } from 'lucide-react';
import type { DashboardMetrics } from '../../../../shared/types';

export interface KpiCardsProps {
  metrics: DashboardMetrics;
}

export function KpiCards({ metrics }: KpiCardsProps): React.ReactElement {
  const cards = [
    {
      label: 'Total Revenue',
      value: `$${metrics.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      growth: metrics.revenueGrowthPercent,
      Icon: DollarSign,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Orders',
      value: metrics.totalOrders.toLocaleString(),
      growth: metrics.ordersGrowthPercent,
      Icon: ShoppingCart,
      accent: 'bg-brand-50 text-brand-600',
    },
    {
      label: 'Average Order Value',
      value: `$${metrics.averageOrderValue.toFixed(2)}`,
      growth: metrics.aovGrowthPercent,
      Icon: TrendingUp,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Active Customers',
      value: metrics.totalCustomers.toLocaleString(),
      growth: metrics.customersGrowthPercent,
      Icon: Users,
      accent: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, growth, Icon, accent }) => {
        const positive = growth >= 0;
        return (
          <div
            key={label}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                {label}
              </span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl font-extrabold text-gray-900">{value}</p>
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
                  positive ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {positive ? (
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {Math.abs(growth).toFixed(1)}%
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
