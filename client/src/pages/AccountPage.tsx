import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Heart,
  LifeBuoy,
  LogOut,
  MapPin,
  Package,
  Settings,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import {
  AddressBook,
  OrderHistory,
  ProfileSettings,
  WishlistGrid,
} from '../components/account';
import { Badge, Button, EmptyState, Skeleton } from '../components/ui';
import { useAuth, useToast } from '../context';
import { enterpriseService } from '../services';

type AccountTab = 'orders' | 'wishlist' | 'addresses' | 'profile' | 'notifications';

interface NotificationRow {
  id: string;
  title?: string;
  message?: string;
  type?: string;
  read?: boolean;
  createdAt?: string;
}

const TABS: {
  id: AccountTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'orders', label: 'Orders', Icon: Package },
  { id: 'wishlist', label: 'Wishlist', Icon: Heart },
  { id: 'addresses', label: 'Addresses', Icon: MapPin },
  { id: 'profile', label: 'Profile & Security', Icon: Settings },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
];

export function AccountPage(): React.ReactElement {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { success } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab') as AccountTab | null;
  const activeTab: AccountTab =
    rawTab && TABS.some((t) => t.id === rawTab) ? rawTab : 'orders';

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    enterpriseService
      .listNotifications()
      .then((list) => {
        if (active) setNotifications(list as unknown as NotificationRow[]);
      })
      .catch(() => {
        // Ignore non-fatal notification load error
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const setTab = (tab: AccountTab) => {
    setSearchParams(tab === 'orders' ? new URLSearchParams() : new URLSearchParams({ tab }));
  };

  const handleMarkRead = async (id: string) => {
    try {
      await enterpriseService.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      success('Notification marked as read');
    } catch {
      // Non-fatal
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-4">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<UserIcon className="h-6 w-6" aria-hidden="true" />}
          title="Sign in to view your account"
          description="Track active deliveries, save addresses, manage wishlists, and redeem loyalty points."
          action={
            <div className="flex gap-3">
              <Link
                to="/login"
                className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                Create Account
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-xl font-extrabold text-white">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-gray-900">{user.name}</h1>
              <Badge variant="brand">{user.role}</Badge>
            </div>
            <p className="text-sm text-gray-600">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/loyalty"
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Rewards Portal
          </Link>
          <Link
            to="/support"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
            Help Desk
          </Link>
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav
            aria-label="Account sections"
            className="flex flex-row overflow-x-auto lg:flex-col gap-1.5 rounded-2xl border border-gray-200 bg-white p-2.5"
          >
            {TABS.map(({ id, label, Icon }) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={selected ? 'page' : undefined}
                  className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    selected
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="lg:col-span-9">
          {activeTab === 'orders' && <OrderHistory />}
          {activeTab === 'wishlist' && <WishlistGrid />}
          {activeTab === 'addresses' && <AddressBook user={user} />}
          {activeTab === 'profile' && <ProfileSettings user={user} />}
          {activeTab === 'notifications' && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-gray-900">Account Notifications</h2>
              {notifications.length === 0 ? (
                <p className="text-sm text-gray-500">You are all caught up — no unread notifications.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {notifications.map((n) => (
                    <li key={n.id} className="flex items-start justify-between gap-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {n.title || 'Order Update'}
                        </p>
                        <p className="text-xs text-gray-600 mt-0.5">{n.message}</p>
                      </div>
                      {!n.read && (
                        <Button size="sm" variant="outline" onClick={() => handleMarkRead(n.id)}>
                          Mark read
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
