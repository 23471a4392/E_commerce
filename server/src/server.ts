/**
 * Oppenheimer E-Commerce API — main HTTP server entry point
 */
import { config } from './config';
import { createApp } from './app';
import { seedDatabase } from './db/seed';
import { createLogger } from '../../shared/utils/logger';

const log = createLogger('server');
const app = createApp();

async function bootstrap() {
  await seedDatabase();

  const server = app.listen(config.port, () => {
    log.info('Oppenheimer Server started', {
      port: config.port,
      env: config.nodeEnv,
      apiBase: `http://localhost:${config.port}/api/v1`,
    });
  });

  const shutdown = (signal: string) => {
    log.info('Graceful shutdown initiated', { signal });
    server.close(() => {
      log.info('HTTP server closed cleanly');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (config.nodeEnv !== 'test') {
  bootstrap().catch((err) => {
    log.error('Fatal server startup error', {
      error: err instanceof Error ? err.message : String(err),
    });
    process.exit(1);
  });
}

export default app;
