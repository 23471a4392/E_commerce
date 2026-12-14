import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services';
import { useAuth } from './AuthContext';

const WISHLIST_STORAGE_KEY = 'oppenheimer_wishlist_v1';

export interface WishlistContextValue {
  wishlistIds: string[];
  wishlistCount: number;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<boolean>;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

function loadGuestWishlist(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const { user, isAuthenticated, setUserWishlist } = useAuth();
  const [guestIds, setGuestIds] = useState<string[]>(() => loadGuestWishlist());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(guestIds));
    } catch {
      // Ignore storage errors
    }
  }, [guestIds]);

  const wishlistIds = useMemo(
    () => (isAuthenticated && user ? user.wishlistProductIds || [] : guestIds),
    [isAuthenticated, user, guestIds]
  );

  const isWishlisted = useCallback(
    (productId: string): boolean => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId: string): Promise<boolean> => {
      if (isAuthenticated) {
        const updated = await authService.toggleWishlist(productId);
        setUserWishlist(updated);
        return updated.includes(productId);
      }
      let nextAdded = false;
      setGuestIds((prev) => {
        if (prev.includes(productId)) {
          nextAdded = false;
          return prev.filter((id) => id !== productId);
        }
        nextAdded = true;
        return [...prev, productId];
      });
      return nextAdded;
    },
    [isAuthenticated, setUserWishlist]
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishlistIds,
      wishlistCount: wishlistIds.length,
      isWishlisted,
      toggleWishlist,
    }),
    [wishlistIds, isWishlisted, toggleWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
