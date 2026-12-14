import { describe, it, expect } from 'vitest';
import { loadConfig } from '../server/src/config';

describe('Server Configuration Loader', () => {
  it('loads sensible development defaults when env vars are omitted', () => {
    const cfg = loadConfig({});
    expect(cfg.port).toBe(5000);
    expect(cfg.nodeEnv).toBe('development');
    expect(cfg.freeShippingThreshold).toBe(100);
    expect(cfg.taxRate).toBe(0.08);
    expect(cfg.defaultPageSize).toBe(12);
  });

  it('parses custom numeric environment overrides', () => {
    const cfg = loadConfig({
      PORT: '8080',
      FREE_SHIPPING_THRESHOLD: '150',
      DEFAULT_TAX_RATE: '0.075',
      NODE_ENV: 'test',
    });
    expect(cfg.port).toBe(8080);
    expect(cfg.freeShippingThreshold).toBe(150);
    expect(cfg.taxRate).toBe(0.075);
  });

  it('rejects invalid numeric environment variables', () => {
    expect(() => loadConfig({ PORT: 'not-a-number' })).toThrow(/Invalid environment variable PORT/);
    expect(() => loadConfig({ DEFAULT_TAX_RATE: '-0.5' })).toThrow(/DEFAULT_TAX_RATE/);
  });

  it('enforces explicit JWT_SECRET in production and uses ephemeral hex key in dev', () => {
    const devCfg = loadConfig({});
    expect(devCfg.jwtSecret).toMatch(/^[a-f0-9]{64}$/);
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET must be explicitly configured/);
    expect(() => loadConfig({ NODE_ENV: 'production', JWT_SECRET: '   ' })).toThrow(/JWT_SECRET must be explicitly configured/);
    const prodCfg = loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'super-secure-prod-key-12345' });
    expect(prodCfg.jwtSecret).toBe('super-secure-prod-key-12345');
  });
});
