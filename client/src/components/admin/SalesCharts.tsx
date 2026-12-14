import React from 'react';
import type {
  CategoryRevenueData,
  MonthlySalesData,
  TopProductMetric,
} from '../../../../shared/types';

export interface SalesChartsProps {
  monthlySales: MonthlySalesData[];
  categoryRevenue: CategoryRevenueData[];
  topProducts: TopProductMetric[];
}

export function SalesCharts({
  monthlySales,
  categoryRevenue,
  topProducts,
}: SalesChartsProps): React.ReactElement {
  const maxMonthlyRevenue = Math.max(1, ...monthlySales.map((m) => m.revenue));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-gray-900">Monthly Revenue Trend</h3>
            <span className="text-xs text-gray-500">{monthlySales.length} periods</span>
          </div>

          <div className="flex items-end gap-3 h-48 pt-4" role="img" aria-label="Monthly revenue bar chart">
            {monthlySales.map((point) => {
              const heightPct = Math.max(8, Math.round((point.revenue / maxMonthlyRevenue) * 100));
              return (
                <div key={point.month} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-semibold text-gray-700">
                    ${Math.round(point.revenue).toLocaleString()}
                  </span>
                  <div
                    className="w-full max-w-[44px] rounded-t-lg bg-brand-600 transition-all hover:bg-brand-500"
                    style={{ height: `${heightPct}%` }}
                    title={`${point.month}: $${point.revenue.toFixed(2)} (${point.orders} orders)`}
                  />
                  <span className="text-xs font-medium text-gray-500">{point.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <h3 className="text-base font-bold text-gray-900">Revenue by Category</h3>
          <div className="space-y-3">
            {categoryRevenue.map((cat) => (
              <div key={cat.categoryName} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-800">{cat.categoryName}</span>
                  <span className="text-gray-600">
                    ${cat.revenue.toLocaleString(undefined, { maximumFractionDigits: 0 })} (
                    {cat.percentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${Math.min(100, cat.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {topProducts.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <h3 className="text-base font-bold text-gray-900">Top Performing SKUs</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 px-4">Category</th>
                  <th className="py-2 px-4">Units Sold</th>
                  <th className="py-2 px-4">Stock</th>
                  <th className="py-2 pl-4 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topProducts.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 font-medium text-gray-900">{item.title}</td>
                    <td className="py-2.5 px-4 text-gray-600">{item.categoryName}</td>
                    <td className="py-2.5 px-4 text-gray-800">{item.totalUnitsSold}</td>
                    <td className="py-2.5 px-4 text-gray-600">{item.stockQuantity}</td>
                    <td className="py-2.5 pl-4 text-right font-bold text-gray-900">
                      ${item.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
