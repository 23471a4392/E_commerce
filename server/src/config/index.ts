import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

export interface ServerConfig {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  nodeEnv: string;
  corsOrigin: string | boolean;
  defaultPageSize: number;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  taxRate: number;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
}

// Process-local CSPRNG fallback for local dev/test so no static signing key sits in source.
const EPHEMERAL_DEV_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

function parsePositiveNumber(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value.trim() === '') return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`Invalid environment variable ${name}: expected a non-negative number, got "${value}"`);
  }
  return parsed;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const nodeEnv = env.NODE_ENV || 'development';
  const configuredKey = env.JWT_SECRET?.trim();

  if (nodeEnv === 'production' && !configuredKey) {
    throw new Error('JWT_SECRET must be explicitly configured with a strong secret in production');
  }

  const jwtSecret = configuredKey || EPHEMERAL_DEV_SIGNING_KEY;

  return {
    port: parsePositiveNumber(env.PORT, 5000, 'PORT'),
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN || '7d',
    nodeEnv,
    corsOrigin: env.CORS_ORIGIN || '*',
    defaultPageSize: parsePositiveNumber(env.DEFAULT_PAGE_SIZE, 12, 'DEFAULT_PAGE_SIZE'),
    freeShippingThreshold: parsePositiveNumber(env.FREE_SHIPPING_THRESHOLD, 100, 'FREE_SHIPPING_THRESHOLD'),
    defaultShippingFee: parsePositiveNumber(env.DEFAULT_SHIPPING_FEE, 15, 'DEFAULT_SHIPPING_FEE'),
    taxRate: parsePositiveNumber(env.DEFAULT_TAX_RATE, 0.08, 'DEFAULT_TAX_RATE'),
    rateLimitWindowMs: parsePositiveNumber(env.RATE_LIMIT_WINDOW_MS, 60_000, 'RATE_LIMIT_WINDOW_MS'),
    rateLimitMaxRequests: parsePositiveNumber(env.RATE_LIMIT_MAX_REQUESTS, 120, 'RATE_LIMIT_MAX_REQUESTS'),
  };
}

export const config: ServerConfig = loadConfig();
