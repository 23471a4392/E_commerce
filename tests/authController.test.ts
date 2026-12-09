import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Response } from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  toggleWishlist,
  addAddress,
  removeAddress,
  changePassword,
} from '../server/src/controllers/authController';
import { AuthenticatedRequest } from '../server/src/middleware/auth';
import { db } from '../server/src/db/database';

function mockRes() {
  const res: Partial<Response> & { statusCode: number; body?: unknown } = { statusCode: 200 };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res as Response;
  });
  res.json = vi.fn((payload: unknown) => {
    res.body = payload;
    return res as Response;
  });
  return res as Response & { statusCode: number; body?: unknown };
}

describe('AuthController', () => {
  beforeEach(() => {
    db.reset();
  });

  it('registers, logs in, and handles profile/wishlist/address actions', async () => {
    const regRes = mockRes();
    await register(
      { body: { name: 'Linus', email: 'linus@example.com', password: 'Password123!' } } as AuthenticatedRequest,
      regRes
    );
    expect(regRes.statusCode).toBe(201);
    const createdUser = (regRes.body as { data: { user: { id: string } } }).data.user;

    const loginRes = mockRes();
    await login(
      { body: { email: 'linus@example.com', password: 'Password123!' } } as AuthenticatedRequest,
      loginRes
    );
    expect(loginRes.statusCode).toBe(200);

    const meRes = mockRes();
    await getMe({ user: db.getUserById(createdUser.id) } as AuthenticatedRequest, meRes);
    expect((meRes.body as { data: { email: string } }).data.email).toBe('linus@example.com');

    const updRes = mockRes();
    await updateProfile(
      { user: db.getUserById(createdUser.id), body: { name: 'Linus Torvalds' } } as AuthenticatedRequest,
      updRes
    );
    expect((updRes.body as { data: { name: string } }).data.name).toBe('Linus Torvalds');

    const wishRes = mockRes();
    await toggleWishlist(
      { user: db.getUserById(createdUser.id), body: { productId: 'prod-1' } } as AuthenticatedRequest,
      wishRes
    );
    expect((wishRes.body as { data: string[] }).data).toEqual(['prod-1']);

    const addrRes = mockRes();
    await addAddress(
      {
        user: db.getUserById(createdUser.id),
        body: {
          fullName: 'Linus',
          email: 'linus@example.com',
          phone: '5550001111',
          street: '1 Kernel Way',
          city: 'Portland',
          state: 'OR',
          postalCode: '97201',
          country: 'US',
        },
      } as AuthenticatedRequest,
      addrRes
    );
    expect(addrRes.statusCode).toBe(201);

    const rmRes = mockRes();
    await removeAddress(
      { user: db.getUserById(createdUser.id), params: { index: '0' } } as unknown as AuthenticatedRequest,
      rmRes
    );
    expect((rmRes.body as { data: { addresses: unknown[] } }).data.addresses).toHaveLength(0);

    const pwRes = mockRes();
    await changePassword(
      {
        user: db.getUserById(createdUser.id),
        body: { currentPassword: 'Password123!', newPassword: 'NewPassword789!' },
      } as AuthenticatedRequest,
      pwRes
    );
    expect((pwRes.body as { success: boolean }).success).toBe(true);
  });
});
