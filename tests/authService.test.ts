import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../server/src/services/authService';
import { db } from '../server/src/db/database';
import { ConflictError, UnauthorizedError, ValidationError } from '../shared/errors/AppError';

describe('AuthService', () => {
  beforeEach(() => {
    db.reset();
  });

  it('registers a user, hashes password, and prevents duplicate emails', async () => {
    const res = await AuthService.registerUser({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123!',
    });

    expect(res.user.email).toBe('ada@example.com');
    expect(res.token).toBeTruthy();

    await expect(
      AuthService.registerUser({ name: 'Ada', email: 'ADA@example.com', password: 'Password123!' })
    ).rejects.toBeInstanceOf(ConflictError);

    await expect(
      AuthService.registerUser({ name: 'Ada', email: 'bad-email', password: 'Password123!' })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('logs in valid users and rejects invalid passwords', async () => {
    await AuthService.registerUser({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'Password123!',
    });

    const loginRes = await AuthService.loginUser('grace@example.com', 'Password123!');
    expect(loginRes.user.lastLoginAt).toBeTruthy();

    await expect(AuthService.loginUser('grace@example.com', 'wrongpass')).rejects.toBeInstanceOf(
      UnauthorizedError
    );
  });

  it('manages address book, wishlist toggle, and password changes', async () => {
    const { user } = await AuthService.registerUser({
      name: 'Alan Turing',
      email: 'alan@example.com',
      password: 'Password123!',
    });

    const withAddr = AuthService.addAddress(user.id, {
      fullName: 'Alan Turing',
      email: 'alan@example.com',
      phone: '5551234567',
      street: '10 Downing St',
      city: 'London',
      state: 'LDN',
      postalCode: 'SW1A 2AA',
      country: 'UK',
    });
    expect(withAddr.addresses).toHaveLength(1);
    expect(withAddr.defaultShippingAddressIndex).toBe(0);

    const removed = AuthService.removeAddress(user.id, 0);
    expect(removed.addresses).toHaveLength(0);

    expect(AuthService.toggleWishlist(user.id, 'prod-1')).toEqual(['prod-1']);
    expect(AuthService.toggleWishlist(user.id, 'prod-1')).toEqual([]);

    await AuthService.changePassword(user.id, 'Password123!', 'NewPassword456!');
    const relogin = await AuthService.loginUser('alan@example.com', 'NewPassword456!');
    expect(relogin.user.id).toBe(user.id);
  });
});
