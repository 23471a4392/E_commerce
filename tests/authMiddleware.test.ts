import { describe, it, expect, beforeEach, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import type { Response, NextFunction } from 'express';
import { authenticateJWT, optionalAuth, requireAdmin, requireRoles, AuthenticatedRequest } from '../server/src/middleware/auth';
import { config } from '../server/src/config';
import { db } from '../server/src/db/database';

function createMockRes() {
  const res: Partial<Response> & { statusCode?: number; body?: unknown } = {};
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res as Response;
  });
  res.json = vi.fn((payload: unknown) => {
    res.body = payload;
    return res as Response;
  });
  return res as Response & { statusCode?: number; body?: unknown };
}

describe('Auth & RBAC Middleware', () => {
  beforeEach(() => {
    db.reset();
    db.createUser(
      {
        id: 'u-cust',
        email: 'cust@example.com',
        name: 'Cust',
        role: 'customer',
        addresses: [],
        wishlistProductIds: [],
        createdAt: new Date().toISOString(),
      },
      'hash'
    );
    db.createUser(
      {
        id: 'u-adm',
        email: 'adm@example.com',
        name: 'Adm',
        role: 'admin',
        addresses: [],
        wishlistProductIds: [],
        createdAt: new Date().toISOString(),
      },
      'hash'
    );
  });

  it('rejects requests without Bearer token with 401', () => {
    const req = { headers: {} } as AuthenticatedRequest;
    const res = createMockRes();
    const next = vi.fn() as unknown as NextFunction;

    authenticateJWT(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('attaches user on valid JWT and passes through', () => {
    const token = jwt.sign({ userId: 'u-cust', role: 'customer' }, config.jwtSecret);
    const req = { headers: { authorization: `Bearer ${token}` } } as AuthenticatedRequest;
    const res = createMockRes();
    const next = vi.fn() as unknown as NextFunction;

    authenticateJWT(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.user?.id).toBe('u-cust');
  });

  it('rejects expired or tampered tokens with 403', () => {
    const req = { headers: { authorization: 'Bearer invalid.jwt.token' } } as AuthenticatedRequest;
    const res = createMockRes();
    const next = vi.fn() as unknown as NextFunction;

    authenticateJWT(req, res, next);
    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows optionalAuth for guests without failing', () => {
    const req = { headers: { authorization: 'Bearer bad' } } as AuthenticatedRequest;
    const res = createMockRes();
    const next = vi.fn() as unknown as NextFunction;

    optionalAuth(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.user).toBeUndefined();
  });

  it('enforces admin and multi-role RBAC guards', () => {
    const res1 = createMockRes();
    const next1 = vi.fn() as unknown as NextFunction;
    requireAdmin({ user: db.getUserById('u-cust') } as AuthenticatedRequest, res1, next1);
    expect(res1.statusCode).toBe(403);

    const res2 = createMockRes();
    const next2 = vi.fn() as unknown as NextFunction;
    requireRoles('vendor', 'admin')({ user: db.getUserById('u-adm') } as AuthenticatedRequest, res2, next2);
    expect(next2).toHaveBeenCalledOnce();
  });
});
