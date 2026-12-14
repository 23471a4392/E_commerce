import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Heart,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth, useCart, useWishlist } from '../../context';

export interface NavbarProps {
  searchSlot?: React.ReactNode;
}

const PRIMARY_LINKS = [
  { to: '/catalog', label: 'Shop All' },
  { to: '/catalog?featured=true', label: 'Featured' },
  { to: '/vendors', label: 'Vendors', icon: Store },
  { to: '/loyalty', label: 'Rewards', icon: Sparkles },
  { to: '/support', label: 'Support' },
];

export function Navbar({ searchSlot }: NavbarProps): React.ReactElement {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const { wishlistCount } = useWishlist();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    navigate(trimmed ? `/catalog?search=${encodeURIComponent(trimmed)}` : '/catalog');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="bg-brand-900 px-4 py-1.5 text-center text-xs font-medium text-brand-50">
        Free standard shipping on orders over $75 · Earn double loyalty points on every order
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-gray-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-extrabold text-white">
              O
            </span>
            <span>Oppenheimer</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5">
            {PRIMARY_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-sm font-medium transition-colors ${
                    active ? 'text-brand-600' : 'text-gray-700 hover:text-brand-600'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="hidden md:block flex-1 max-w-md">
          {searchSlot || (
            <form onSubmit={handleQuickSearch} role="search" className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search products, brands, categories..."
                aria-label="Search products"
                className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-500 focus:border-brand-500 focus:bg-white"
              />
            </form>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated && user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/account"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                <UserIcon className="h-4 w-4 text-gray-500" aria-hidden="true" />
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
              >
                Join
              </Link>
            </div>
          )}

          <Link
            to="/account?tab=wishlist"
            className="relative rounded-lg p-2 text-gray-700 hover:bg-gray-100"
            aria-label={`Wishlist (${wishlistCount} items)`}
          >
            <Heart className="h-5 w-5" aria-hidden="true" />
            {wishlistCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-accent-600 px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            className="relative inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
            aria-label={`Shopping cart (${itemCount} items)`}
          >
            <ShoppingBag className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-semibold text-white">
              {itemCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg p-2 text-gray-700 hover:bg-gray-100 lg:hidden"
            aria-expanded={mobileOpen}
            aria-label="Toggle mobile menu"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-gray-200 bg-white px-4 py-4 lg:hidden space-y-3">
          <div className="md:hidden">
            {searchSlot || (
              <form onSubmit={handleQuickSearch} role="search" className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search catalog..."
                  aria-label="Search products mobile"
                  className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-9 pr-3 text-sm"
                />
              </form>
            )}
          </div>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {PRIMARY_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-100"
              >
                {item.label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50"
              >
                Admin Console
              </Link>
            )}
            <div className="mt-2 border-t border-gray-100 pt-2 flex items-center gap-3">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/account"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-center text-sm font-medium"
                  >
                    Account
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-center text-sm font-medium"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg bg-brand-600 px-3 py-2 text-center text-sm font-medium text-white"
                  >
                    Join
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
