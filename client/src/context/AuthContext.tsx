import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ShippingAddress, User } from '../../../shared/types';
import {
  authService,
  clearStoredToken,
  getStoredToken,
  type LoginPayload,
  type RegisterPayload,
} from '../services';

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  isVendor: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<User | null>;
  updateProfile: (payload: {
    name?: string;
    phone?: string;
    avatarUrl?: string;
    addresses?: ShippingAddress[];
  }) => Promise<User>;
  addAddress: (address: ShippingAddress, makeDefault?: boolean) => Promise<User>;
  removeAddress: (index: number) => Promise<User>;
  setUserWishlist: (wishlistProductIds: string[]) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }

    setIsLoading(true);
    try {
      const current = await authService.getMe();
      setUser(current);
      return current;
    } catch {
      clearStoredToken();
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    authService
      .getMe()
      .then((current) => {
        if (active) setUser(current);
      })
      .catch(() => {
        if (active) {
          clearStoredToken();
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    const res = await authService.login(payload);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    const res = await authService.register(payload);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (payload: {
      name?: string;
      phone?: string;
      avatarUrl?: string;
      addresses?: ShippingAddress[];
    }): Promise<User> => {
      const updated = await authService.updateProfile(payload);
      setUser(updated);
      return updated;
    },
    []
  );

  const addAddress = useCallback(
    async (address: ShippingAddress, makeDefault = false): Promise<User> => {
      const updated = await authService.addAddress(address, makeDefault);
      setUser(updated);
      return updated;
    },
    []
  );

  const removeAddress = useCallback(async (index: number): Promise<User> => {
    const updated = await authService.removeAddress(index);
    setUser(updated);
    return updated;
  }, []);

  const setUserWishlist = useCallback((wishlistProductIds: string[]) => {
    setUser((prev) => (prev ? { ...prev, wishlistProductIds } : prev));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      isAdmin: user?.role === 'admin',
      isVendor: user?.role === 'vendor' || user?.role === 'admin',
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      addAddress,
      removeAddress,
      setUserWishlist,
    }),
    [
      user,
      isLoading,
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      addAddress,
      removeAddress,
      setUserWishlist,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
