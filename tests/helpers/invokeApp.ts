import http from 'node:http';
import { Socket } from 'node:net';
import { Express } from 'express';

export interface InvokeResult {
  status: number;
  headers: http.OutgoingHttpHeaders;
  body: unknown;
}

export function invokeApp(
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
      ...(payload
        ? {
            'content-type': 'application/json',
            'content-length': String(Buffer.byteLength(payload)),
          }
        : {}),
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
        // Non-JSON payload (CSV, HTML)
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
