import express, { Express } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config';
import apiRoutes from './routes';
import {
  createAuthRateLimiter,
  createRateLimiter,
  requestCorrelation,
  securityHeaders,
} from './middleware/security';
import { sanitizeBody } from './middleware/validate';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { db } from './db/database';

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use(securityHeaders);
  app.use(requestCorrelation);
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(sanitizeBody);

  if (config.nodeEnv !== 'test') {
    app.use(morgan('dev'));
    app.use('/api/v1/auth/login', createAuthRateLimiter());
    app.use('/api/v1/auth/register', createAuthRateLimiter());
    app.use('/api', createRateLimiter());
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'OK',
      service: 'Oppenheimer E-Commerce API',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      stats: {
        products: db.products.size,
        categories: db.categories.size,
        orders: db.orders.size,
      },
    });
  });

  app.use('/api/v1', apiRoutes);

  app.get('/', (_req, res) => {
    res.type('html').send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Oppenheimer Store API</title></head>
<body style="font-family:system-ui;max-width:640px;margin:2rem auto;padding:0 1rem">
  <h1>Oppenheimer E-Commerce API v2.0</h1>
  <p>Status: running (${db.products.size} products loaded)</p>
  <ul>
    <li><a href="/api/health">/api/health</a></li>
    <li><a href="/api/v1/products">/api/v1/products</a></li>
    <li><a href="/api/v1/categories">/api/v1/categories</a></li>
  </ul>
</body></html>`);
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
