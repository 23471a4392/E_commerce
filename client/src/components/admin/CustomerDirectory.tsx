import React, { useEffect, useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import type { User } from '../../../../shared/types';
import { useToast } from '../../context';
import { enterpriseService } from '../../services';
import { Badge, Skeleton } from '../ui';

interface CustomerRow extends User {
  orderCount?: number;
  totalSpent?: number;
}

export function CustomerDirectory(): React.ReactElement {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const { error } = useToast();

  useEffect(() => {
    let active = true;
    enterpriseService
      .listCustomers()
      .then((list) => {
        if (active) setCustomers(list as CustomerRow[]);
      })
      .catch((err) => {
        if (active) {
          error('Customer load failed', err instanceof Error ? err.message : 'Try again.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [error]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q)
    );
  }, [customers, query]);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold text-gray-900">Customer Directory</h2>
            <p className="text-xs text-gray-500">
              {customers.length} registered accounts with order count and lifetime spend.
            </p>
          </div>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers..."
            aria-label="Search customers"
            className="rounded-lg border border-gray-300 bg-gray-50 py-1.5 pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 px-3">Email</th>
                <th className="py-2 px-3">Role</th>
                <th className="py-2 px-3">Orders</th>
                <th className="py-2 pl-3 text-right">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((cust) => (
                <tr key={cust.id}>
                  <td className="py-2.5 pr-4 font-medium text-gray-900">{cust.name}</td>
                  <td className="py-2.5 px-3 text-gray-600">{cust.email}</td>
                  <td className="py-2.5 px-3">
                    <Badge variant={cust.role === 'admin' ? 'warning' : 'neutral'}>
                      {cust.role}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-3">{cust.orderCount ?? 0}</td>
                  <td className="py-2.5 pl-3 text-right font-semibold text-gray-900">
                    ${(cust.totalSpent ?? 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
