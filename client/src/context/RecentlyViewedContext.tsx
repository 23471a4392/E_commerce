import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Product } from '../../../shared/types';

const RECENTLY_VIEWED_KEY = 'oppenheimer_recently_viewed_v1';
const MAX_RECENT_ITEMS = 12;

export interface RecentlyViewedItem {
  id: string;
  slug: string;
  title: string;
  basePrice: number;
  compareAtPrice?: number;
  thumbnail: string;
  rating: number;
  categoryName: string;
  viewedAt: string;
}

export interface RecentlyViewedContextValue {
  items: RecentlyViewedItem[];
  recordView: (product: Product) => void;
  clearHistory: () => void;
}

const RecentlyViewedContext = createContext<RecentlyViewedContextValue | undefined>(undefined);

function loadRecentHistory(): RecentlyViewedItem[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentlyViewedItem[]) : [];
  } catch {
    return [];
  }
}

export function RecentlyViewedProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const [items, setItems] = useState<RecentlyViewedItem[]>(() => loadRecentHistory());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  const recordView = useCallback((product: Product) => {
    const snapshot: RecentlyViewedItem = {
      id: product.id,
      slug: product.slug,
      title: product.title,
      basePrice: product.basePrice,
      compareAtPrice: product.compareAtPrice,
      thumbnail: product.thumbnail || product.images[0] || '',
      rating: product.rating,
      categoryName: product.categoryName,
      viewedAt: new Date().toISOString(),
    };

    setItems((prev) => {
      const filtered = prev.filter((item) => item.id !== product.id);
      return [snapshot, ...filtered].slice(0, MAX_RECENT_ITEMS);
    });
  }, []);

  const clearHistory = useCallback(() => {
    setItems([]);
  }, []);

  const value = useMemo<RecentlyViewedContextValue>(
    () => ({ items, recordView, clearHistory }),
    [items, recordView, clearHistory]
  );

  return (
    <RecentlyViewedContext.Provider value={value}>{children}</RecentlyViewedContext.Provider>
  );
}

export function useRecentlyViewed(): RecentlyViewedContextValue {
  const ctx = useContext(RecentlyViewedContext);
  if (!ctx) {
    throw new Error('useRecentlyViewed must be used within a RecentlyViewedProvider');
  }
  return ctx;
}
