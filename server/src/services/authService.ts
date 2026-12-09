import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';
import { db } from '../db/database';
import { AuthResponse, User, UserRole } from '../../../shared/types/user';
import { ShippingAddress } from '../../../shared/types/order';
import { ValidationUtils } from '../../../shared/utils/validation';
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../../shared/errors/AppError';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export class AuthService {
  private static getSaltRounds(): number {
    return process.env.NODE_ENV === 'test' ? 4 : 10;
  }

  private static signToken(user: User): string {
    return jwt.sign({ userId: user.id, role: user.role }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
    });
  }

  public static async registerUser(input: RegisterInput): Promise<AuthResponse> {
    if (!input.name || input.name.trim().length < 2) {
      throw new ValidationError('Name must be at least 2 characters long.');
    }
    if (!ValidationUtils.isValidEmail(input.email)) {
      throw new ValidationError('Please provide a valid email address.');
    }
    if (!input.password || input.password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters long.');
    }

    const normalizedEmail = input.email.toLowerCase().trim();
    if (db.getUserByEmail(normalizedEmail)) {
      throw new ConflictError('An account with this email address already exists.');
    }

    const hashedPassword = await bcrypt.hash(input.password, this.getSaltRounds());
    const newUser: User = {
      id: `usr-${uuidv4()}`,
      email: normalizedEmail,
      name: input.name.trim(),
      role: input.role || 'customer',
      addresses: [],
      wishlistProductIds: [],
      createdAt: new Date().toISOString(),
    };

    db.createUser(newUser, hashedPassword);
    return {
      user: newUser,
      token: this.signToken(newUser),
      expiresIn: config.jwtExpiresIn,
    };
  }

  public static async loginUser(email: string, password: string): Promise<AuthResponse> {
    if (!email || !password) {
      throw new ValidationError('Email and password are required.');
    }
    const user = db.getUserByEmail(email);
    const hash = db.getUserPasswordHash(email);
    if (!user || !hash) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const isValid = await bcrypt.compare(password, hash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const updatedUser = db.updateUser(user.id, { lastLoginAt: new Date().toISOString() }) ?? user;
    return {
      user: updatedUser,
      token: this.signToken(updatedUser),
      expiresIn: config.jwtExpiresIn,
    };
  }

  public static updateProfile(
    userId: string,
    patch: { name?: string; phone?: string; avatarUrl?: string; addresses?: ShippingAddress[] }
  ): User {
    const existing = db.getUserById(userId);
    if (!existing) throw new NotFoundError('User', userId);

    const updated = db.updateUser(userId, {
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      phone: patch.phone !== undefined ? patch.phone.trim() : existing.phone,
      avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : existing.avatarUrl,
      addresses: patch.addresses !== undefined ? patch.addresses : existing.addresses,
    });
    return updated!;
  }

  public static addAddress(userId: string, address: ShippingAddress, makeDefault = false): User {
    const user = db.getUserById(userId);
    if (!user) throw new NotFoundError('User', userId);
    if (!address.street || !address.city || !address.postalCode) {
      throw new ValidationError('Street, city, and postal code are required.');
    }
    const nextAddresses = [...user.addresses, address];
    const defaultIndex = makeDefault || user.addresses.length === 0 ? nextAddresses.length - 1 : user.defaultShippingAddressIndex;
    return db.updateUser(userId, { addresses: nextAddresses, defaultShippingAddressIndex: defaultIndex })!;
  }

  public static removeAddress(userId: string, index: number): User {
    const user = db.getUserById(userId);
    if (!user) throw new NotFoundError('User', userId);
    if (index < 0 || index >= user.addresses.length) {
      throw new ValidationError('Invalid address index.');
    }
    const nextAddresses = user.addresses.filter((_, idx) => idx !== index);
    let defaultIndex = user.defaultShippingAddressIndex;
    if (nextAddresses.length === 0) {
      defaultIndex = undefined;
    } else if (defaultIndex !== undefined && defaultIndex >= nextAddresses.length) {
      defaultIndex = 0;
    }
    return db.updateUser(userId, { addresses: nextAddresses, defaultShippingAddressIndex: defaultIndex })!;
  }

  public static toggleWishlist(userId: string, productId: string): string[] {
    const user = db.getUserById(userId);
    if (!user) throw new NotFoundError('User', userId);
    if (!productId) throw new ValidationError('productId is required.');

    const wishlist = new Set(user.wishlistProductIds);
    if (wishlist.has(productId)) {
      wishlist.delete(productId);
    } else {
      wishlist.add(productId);
    }
    const next = Array.from(wishlist);
    db.updateUser(userId, { wishlistProductIds: next });
    return next;
  }

  public static async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = db.getUserById(userId);
    if (!user) throw new NotFoundError('User', userId);
    if (!newPassword || newPassword.length < 8) {
      throw new ValidationError('New password must be at least 8 characters long.');
    }
    const currentHash = db.getUserPasswordHash(user.email);
    if (!currentHash || !(await bcrypt.compare(currentPassword, currentHash))) {
      throw new UnauthorizedError('Current password is incorrect.');
    }
    const nextHash = await bcrypt.hash(newPassword, this.getSaltRounds());
    db.userPasswords.set(user.email.toLowerCase(), nextHash);
  }
}
