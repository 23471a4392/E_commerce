import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../../../shared/errors/AppError';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function stripPrototypePollution(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripPrototypePollution);
  }
  if (value && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(k)) continue;
      clean[k] = typeof v === 'string' ? v.trim() : stripPrototypePollution(v);
    }
    return clean;
  }
  return value;
}

export function sanitizeBody(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = stripPrototypePollution(req.body);
  }
  next();
}

export function requireBodyFields(fields: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const body = (req.body || {}) as Record<string, unknown>;
    const missing = fields.filter((field) => {
      const val = body[field];
      return val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
    });

    if (missing.length > 0) {
      next(new ValidationError(`Missing required field(s): ${missing.join(', ')}`, { missing }));
      return;
    }
    next();
  };
}

export function validateCatalogQuery(req: Request, _res: Response, next: NextFunction): void {
  const { page, limit, minPrice, maxPrice, rating } = req.query;

  if (page !== undefined) {
    const p = Number(page);
    if (!Number.isInteger(p) || p < 1) {
      next(new ValidationError('Query parameter "page" must be an integer >= 1'));
      return;
    }
  }

  if (limit !== undefined) {
    const l = Number(limit);
    if (!Number.isInteger(l) || l < 1 || l > 100) {
      next(new ValidationError('Query parameter "limit" must be an integer between 1 and 100'));
      return;
    }
  }

  if (minPrice !== undefined && (Number.isNaN(Number(minPrice)) || Number(minPrice) < 0)) {
    next(new ValidationError('Query parameter "minPrice" must be a non-negative number'));
    return;
  }

  if (maxPrice !== undefined && (Number.isNaN(Number(maxPrice)) || Number(maxPrice) < 0)) {
    next(new ValidationError('Query parameter "maxPrice" must be a non-negative number'));
    return;
  }

  if (minPrice !== undefined && maxPrice !== undefined && Number(minPrice) > Number(maxPrice)) {
    next(new ValidationError('Query parameter "minPrice" cannot exceed "maxPrice"'));
    return;
  }

  if (rating !== undefined) {
    const r = Number(rating);
    if (Number.isNaN(r) || r < 0 || r > 5) {
      next(new ValidationError('Query parameter "rating" must be between 0 and 5'));
      return;
    }
  }

  next();
}
