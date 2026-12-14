import type { AuthResponse, ShippingAddress, User } from '../../../shared/types';
import { apiClient, clearStoredToken, setStoredToken } from './apiClient';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>('/auth/login', payload, { skipAuth: true });
    if (res?.token) setStoredToken(res.token);
    return res;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>('/auth/register', payload, { skipAuth: true });
    if (res?.token) setStoredToken(res.token);
    return res;
  },

  logout(): void {
    clearStoredToken();
  },

  getMe(): Promise<User> {
    return apiClient.get<User>('/auth/me');
  },

  updateProfile(payload: {
    name?: string;
    phone?: string;
    avatarUrl?: string;
    addresses?: ShippingAddress[];
  }): Promise<User> {
    return apiClient.put<User>('/auth/profile', payload);
  },

  addAddress(address: ShippingAddress, makeDefault = false): Promise<User> {
    return apiClient.post<User>('/auth/addresses', { address, makeDefault });
  },

  removeAddress(index: number): Promise<User> {
    return apiClient.delete<User>(`/auth/addresses/${index}`);
  },

  toggleWishlist(productId: string): Promise<string[]> {
    return apiClient.post<string[]>('/auth/wishlist', { productId });
  },

  changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    return apiClient.post('/auth/change-password', { currentPassword, newPassword });
  },
};
