import { describe, expect, it } from 'vitest';
import { createApp } from '../server/src/app';
import { seedDatabase } from '../server/src/db/seed';
import { invokeApp } from './helpers/invokeApp';

describe('HTTP ETag and Cache-Control Middleware', () => {
  it('emits ETag & Cache-Control on catalog reads and responds 304 on matching If-None-Match', async () => {
    await seedDatabase();
    const app = createApp();

    const first = await invokeApp(app, 'GET', '/api/v1/categories');
    expect(first.status).toBe(200);
    const etag = first.headers['etag'];
    expect(typeof etag).toBe('string');
    expect(etag).toMatch(/^W\/"/);
    expect(String(first.headers['cache-control'])).toContain('public, max-age=120');

    const second = await invokeApp(app, 'GET', '/api/v1/categories', {
      headers: { 'if-none-match': String(etag) },
    });
    expect(second.status).toBe(304);
  });

  it('sets no-store headers on sensitive auth endpoints', async () => {
    const app = createApp();
    const res = await invokeApp(app, 'GET', '/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(String(res.headers['cache-control'])).toContain('no-store');
  });
});
