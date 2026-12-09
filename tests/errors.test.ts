import { describe, it, expect } from 'vitest';
import {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  InsufficientStockError,
  RateLimitError,
  isAppError,
} from '../shared/errors/AppError';

describe('Shared AppError Hierarchy', () => {
  it('constructs subclasses with accurate HTTP status codes and codes', () => {
    expect(new ValidationError('Invalid email', { field: 'email' }).statusCode).toBe(400);
    expect(new UnauthorizedError().statusCode).toBe(401);
    expect(new ForbiddenError().statusCode).toBe(403);
    expect(new NotFoundError('Product', 'abc').statusCode).toBe(404);
    expect(new NotFoundError('Product', 'abc').message).toBe("Product 'abc' not found");
    expect(new ConflictError().statusCode).toBe(409);
    expect(new InsufficientStockError('Headphones', 2, 5).statusCode).toBe(422);
    expect(new RateLimitError(30).statusCode).toBe(429);
  });

  it('serializes cleanly via toJSON()', () => {
    const err = new InsufficientStockError('Laptop', 1, 3);
    expect(err.toJSON()).toEqual({
      success: false,
      error: {
        code: 'INSUFFICIENT_STOCK',
        message: "Insufficient stock for 'Laptop': requested 3, available 1",
        details: { productTitle: 'Laptop', available: 1, requested: 3 },
      },
    });
  });

  it('identifies AppError instances via isAppError()', () => {
    expect(isAppError(new AppError('boom'))).toBe(true);
    expect(isAppError(new NotFoundError('Order'))).toBe(true);
    expect(isAppError(new Error('standard'))).toBe(false);
    expect(isAppError(null)).toBe(false);
  });
});
