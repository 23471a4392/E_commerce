import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import {
  stripPrototypePollution,
  sanitizeBody,
  requireBodyFields,
  validateCatalogQuery,
} from '../server/src/middleware/validate';
import { ValidationError } from '../shared/errors/AppError';

describe('Validation Middleware', () => {
  it('strips prototype pollution keys and trims string fields', () => {
    const payload = JSON.parse('{"name":"  Alex  ","__proto__":{"admin":true},"nested":{"constructor":"bad","ok":"hi "}}');
    const clean = stripPrototypePollution(payload) as Record<string, unknown>;

    expect(clean.name).toBe('Alex');
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
    expect((clean.nested as Record<string, unknown>).ok).toBe('hi');
    expect(Object.prototype.hasOwnProperty.call(clean.nested as object, 'constructor')).toBe(false);
  });

  it('sanitizes req.body in-place via sanitizeBody middleware', () => {
    const req = { body: { email: '  alex@example.com  ' } } as Request;
    const next = vi.fn() as unknown as NextFunction;
    sanitizeBody(req, {} as Response, next);
    expect(req.body.email).toBe('alex@example.com');
    expect(next).toHaveBeenCalledOnce();
  });

  it('validates required body fields and passes ValidationError to next()', () => {
    const mw = requireBodyFields(['email', 'password']);
    const nextFail = vi.fn();
    mw({ body: { email: 'a@b.com', password: '  ' } } as Request, {} as Response, nextFail as NextFunction);
    expect(nextFail.mock.calls[0][0]).toBeInstanceOf(ValidationError);

    const nextOk = vi.fn();
    mw({ body: { email: 'a@b.com', password: 'secret' } } as Request, {} as Response, nextOk as NextFunction);
    expect(nextOk).toHaveBeenCalledWith();
  });

  it('validates catalog query bounds', () => {
    const nextValid = vi.fn();
    validateCatalogQuery({ query: { page: '1', limit: '24', minPrice: '10', maxPrice: '500', rating: '4' } } as unknown as Request, {} as Response, nextValid as NextFunction);
    expect(nextValid).toHaveBeenCalledWith();

    const nextBadLimit = vi.fn();
    validateCatalogQuery({ query: { limit: '500' } } as unknown as Request, {} as Response, nextBadLimit as NextFunction);
    expect(nextBadLimit.mock.calls[0][0]).toBeInstanceOf(ValidationError);

    const nextBadRange = vi.fn();
    validateCatalogQuery({ query: { minPrice: '200', maxPrice: '50' } } as unknown as Request, {} as Response, nextBadRange as NextFunction);
    expect(nextBadRange.mock.calls[0][0]).toBeInstanceOf(ValidationError);
  });
});
