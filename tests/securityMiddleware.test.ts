import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import {
  securityHeaders,
  requestCorrelation,
  createRateLimiter,
  RequestWithId,
} from '../server/src/middleware/security';

function makeRes() {
  const headers: Record<string, string> = {};
  const res: Partial<Response> & { statusCode?: number; body?: unknown; headers: Record<string, string> } = {
    headers,
    setHeader: vi.fn((k: string, v: string) => {
      headers[k] = v;
      return res as Response;
    }),
    status: vi.fn((code: number) => {
      res.statusCode = code;
      return res as Response;
    }),
    json: vi.fn((payload: unknown) => {
      res.body = payload;
      return res as Response;
    }),
  };
  return res as Response & { statusCode?: number; body?: unknown; headers: Record<string, string> };
}

describe('Security Middleware', () => {
  it('sets hardened HTTP security headers', () => {
    const res = makeRes();
    const next = vi.fn() as unknown as NextFunction;
    securityHeaders({} as Request, res, next);

    expect(res.headers['X-Content-Type-Options']).toBe('nosniff');
    expect(res.headers['X-Frame-Options']).toBe('DENY');
    expect(res.headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers['Cross-Origin-Opener-Policy']).toBe('same-origin');
    expect(res.headers['Content-Security-Policy']).toContain("default-src 'self'");
    expect(next).toHaveBeenCalledOnce();
  });

  it('propagates incoming x-request-id or generates one', () => {
    const req1 = { headers: { 'x-request-id': 'trace-999' } } as unknown as RequestWithId;
    const res1 = makeRes();
    requestCorrelation(req1, res1, vi.fn() as unknown as NextFunction);
    expect(req1.requestId).toBe('trace-999');
    expect(res1.headers['X-Request-Id']).toBe('trace-999');

    const req2 = { headers: {} } as unknown as RequestWithId;
    const res2 = makeRes();
    requestCorrelation(req2, res2, vi.fn() as unknown as NextFunction);
    expect(req2.requestId).toBeTruthy();
    expect(res2.headers['X-Request-Id']).toBe(req2.requestId);
  });

  it('enforces per-IP rate limit and emits rate-limit headers', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });
    const req = { ip: '10.0.0.1' } as Request;

    const res1 = makeRes();
    const next1 = vi.fn() as unknown as NextFunction;
    limiter(req, res1, next1);
    expect(next1).toHaveBeenCalledOnce();
    expect(res1.headers['X-RateLimit-Remaining']).toBe('1');

    const res2 = makeRes();
    const next2 = vi.fn() as unknown as NextFunction;
    limiter(req, res2, next2);
    expect(next2).toHaveBeenCalledOnce();
    expect(res2.headers['X-RateLimit-Remaining']).toBe('0');

    const res3 = makeRes();
    const next3 = vi.fn() as unknown as NextFunction;
    limiter(req, res3, next3);
    expect(next3).not.toHaveBeenCalled();
    expect(res3.statusCode).toBe(429);
    expect(res3.headers['Retry-After']).toBeTruthy();
  });
});
