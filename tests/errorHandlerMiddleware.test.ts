import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { asyncHandler, notFoundHandler, errorHandler } from '../server/src/middleware/errorHandler';
import { NotFoundError, ValidationError } from '../shared/errors/AppError';

function createMockRes() {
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

describe('Error Handler Middleware', () => {
  it('forwards NotFoundError from notFoundHandler', () => {
    const next = vi.fn();
    notFoundHandler({ method: 'GET', originalUrl: '/api/v1/missing' } as Request, createMockRes(), next as NextFunction);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(NotFoundError);
    expect(err.statusCode).toBe(404);
  });

  it('serializes AppError with matching HTTP status code and requestId', () => {
    const res = createMockRes();
    const req = { originalUrl: '/api/v1/orders', requestId: 'req-42' } as unknown as Request;
    errorHandler(new ValidationError('Invalid quantity'), req, res, vi.fn() as unknown as NextFunction);

    expect(res.statusCode).toBe(400);
    expect((res.body as { requestId: string; message: string }).requestId).toBe('req-42');
    expect((res.body as { message: string }).message).toBe('Invalid quantity');
  });

  it('handles unexpected errors with 500 and catches rejected promises in asyncHandler', async () => {
    const next = vi.fn();
    const wrapped = asyncHandler(async () => {
      throw new Error('Database timeout');
    });

    await wrapped({} as Request, createMockRes(), next as NextFunction);
    expect(next).toHaveBeenCalledOnce();
    expect(next.mock.calls[0][0]).toBeInstanceOf(Error);

    const res = createMockRes();
    errorHandler(new Error('Unexpected failure'), { originalUrl: '/' } as Request, res, vi.fn() as unknown as NextFunction);
    expect(res.statusCode).toBe(500);
  });
});
