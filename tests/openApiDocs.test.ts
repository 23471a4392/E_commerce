import { describe, it, expect } from 'vitest';
import { buildOpenApiSpec } from '../server/src/docs/openapi';

describe('OpenAPI 3.0 Specification', () => {
  it('generates valid OpenAPI 3.0.3 schema covering all domain paths', () => {
    const spec = buildOpenApiSpec('/api/v1');
    expect(spec.openapi).toBe('3.0.3');
    expect(spec.info.version).toBe('2.0.0');
    expect(Object.keys(spec.paths).length).toBeGreaterThanOrEqual(20);
    expect(spec.paths['/products']).toBeDefined();
    expect(spec.paths['/orders']).toBeDefined();
    expect(spec.paths['/loyalty/redeem']).toBeDefined();
    expect(spec.paths['/admin/export/orders.csv']).toBeDefined();
  });
});
