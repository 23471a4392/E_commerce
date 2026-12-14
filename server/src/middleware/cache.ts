import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';

export function computeWeakEtag(payload: unknown): string {
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const digest = crypto.createHash('sha256').update(serialized).digest('base64url').slice(0, 22);
  return `W/"${digest}"`;
}

export function cacheHeadersAndEtag(maxAgeSeconds = 60) {
  const safeAge = Math.max(0, Math.floor(maxAgeSeconds));
  const swr = safeAge * 2;

  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }

    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const etag = computeWeakEtag(body);
        res.setHeader('ETag', etag);
        res.setHeader(
          'Cache-Control',
          safeAge > 0
            ? `public, max-age=${safeAge}, stale-while-revalidate=${swr}`
            : 'no-cache'
        );

        const ifNoneMatch = req.headers['if-none-match'];
        if (typeof ifNoneMatch === 'string' && ifNoneMatch.split(',').map((s) => s.trim()).includes(etag)) {
          res.status(304).end();
          return res;
        }
      }
      return originalJson(body);
    }) as Response['json'];

    next();
  };
}

export function noStoreHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
}
