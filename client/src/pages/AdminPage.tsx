import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  Package,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import {
  CouponManager,
  CustomerDirectory,
  Dashboard,
  InventoryManager,
  OrderFulfillmentManager,
  ProductManager,
} from '../components/admin';
import { EmptyState } from '../components/ui';
import { useAuth } from '../context';

type AdminTab = 'overview' | 'products' | 'orders' | 'inventory' | 'growth';

const ADMIN_TABS: {
  id: AdminTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Analytics', Icon: BarChart3 },
  { id: 'products', label: 'Catalog SKUs', Icon: Package },
  { id: 'orders', label: 'Orders & Fulfillment', Icon: Truck },
  { id: 'inventory', label: 'Warehouses', Icon: Boxes },
  { id: 'growth', label: 'Customers & Coupons', Icon: Tag },
];

export function AdminPage(): React.ReactElement {
  const { isAuthenticated, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-rose-500" aria-hidden="true" />}
          title="Administrator Access Required"
          description="Sign in with an authorized administrator account to access enterprise operations."
          action={
            <Link
              to="/login"
              className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Sign In
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Enterprise Admin Console</h1>
            <p className="text-sm text-gray-600">
              Manage catalog inventory, warehouse fulfillment, promotions, and sales KPIs.
            </p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Admin console modules"
        className="flex flex-wrap gap-2 rounded-2xl border border-gray-200 bg-white p-2"
      >
        {ADMIN_TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div>
        {activeTab === 'overview' && <Dashboard />}
        {activeTab === 'products' && <ProductManager />}
        {activeTab === 'orders' && <OrderFulfillmentManager />}
        {activeTab === 'inventory' && <InventoryManager />}
        {activeTab === 'growth' && (
          <div className="space-y-8">
            <CouponManager />
            <CustomerDirectory />
          </div>
        )}
      </div>
    </div>
  );
}
