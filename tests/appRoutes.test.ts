import { describe, it, expect, beforeAll } from 'vitest';
import http from 'node:http';
import { Socket } from 'node:net';
import { Express } from 'express';
import { createApp } from '../server/src/app';
import { seedDatabase } from '../server/src/db/seed';
import { db } from '../server/src/db/database';

interface InvokeResult {
  status: number;
  headers: http.OutgoingHttpHeaders;
  body: unknown;
}

function invokeApp(
  app: Express,
  method: string,
  url: string,
  options: { headers?: Record<string, string>; body?: unknown } = {}
): Promise<InvokeResult> {
  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;

    const payload = options.body !== undefined ? JSON.stringify(options.body) : undefined;
    req.headers = {
      host: 'localhost:5000',
      ...(payload ? { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(payload)) } : {}),
      ...(options.headers || {}),
    };

    const res = new http.ServerResponse(req);
    const chunks: Buffer[] = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = ((chunk: unknown, ...args: unknown[]) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return (origWrite as (...a: unknown[]) => boolean)(chunk, ...args);
    }) as typeof res.write;

    res.end = ((chunk?: unknown, ...args: unknown[]) => {
      if (chunk && typeof chunk !== 'function') {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed: unknown = raw;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        // non-JSON response (e.g., HTML)
      }
      resolve({ status: res.statusCode, headers: res.getHeaders(), body: parsed });
      return (origEnd as (...a: unknown[]) => http.ServerResponse)(chunk, ...args);
    }) as typeof res.end;

    res.on('error', reject);
    app(req, res);
    if (payload) req.push(payload);
    req.push(null);
  });
}

describe('Express App HTTP Routes', () => {
  let app: Express;

  beforeAll(async () => {
    await seedDatabase(db, true);
    app = createApp();
  });

  it('serves health check and catalog products through full Express pipeline', async () => {
    const healthRes = await invokeApp(app, 'GET', '/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
    expect(healthRes.headers['x-request-id']).toBeTruthy();

    const health = healthRes.body as { status: string; stats: { products: number } };
    expect(health.status).toBe('OK');
    expect(health.stats.products).toBeGreaterThan(0);

    const productsRes = await invokeApp(app, 'GET', '/api/v1/products?limit=5');
    expect(productsRes.status).toBe(200);
    const productsData = productsRes.body as { success: boolean; data: { products: unknown[] } };
    expect(productsData.success).toBe(true);
    expect(productsData.data.products).toHaveLength(5);
  });

  it('enforces authentication on protected routes and returns 404 on unknown routes', async () => {
    const unauth = await invokeApp(app, 'GET', '/api/v1/auth/me');
    expect(unauth.status).toBe(401);

    const loginRes = await invokeApp(app, 'POST', '/api/v1/auth/login', {
      body: { email: 'alex@example.com', password: 'password123' },
    });
    expect(loginRes.status).toBe(200);
    const token = (loginRes.body as { data: { token: string } }).data.token;

    const meRes = await invokeApp(app, 'GET', '/api/v1/auth/me', {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(meRes.status).toBe(200);
    expect((meRes.body as { data: { email: string } }).data.email).toBe('alex@example.com');

    const missing = await invokeApp(app, 'GET', '/api/v1/does-not-exist');
    expect(missing.status).toBe(404);
  });
});
