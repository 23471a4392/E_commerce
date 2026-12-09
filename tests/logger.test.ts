import { describe, it, expect } from 'vitest';
import { Logger, LogEntry, redactSensitiveFields } from '../shared/utils/logger';

describe('Structured Logger', () => {
  it('filters log levels below configured minimum', () => {
    const captured: LogEntry[] = [];
    const log = new Logger('orders', 'warn', (e) => captured.push(e));

    log.debug('debug msg');
    log.info('info msg');
    log.warn('warn msg', { orderId: 'ord-1' });
    log.error('error msg', { code: 500 }, 'req-123');

    expect(captured).toHaveLength(2);
    expect(captured[0].level).toBe('warn');
    expect(captured[0].context).toBe('orders');
    expect(captured[1].correlationId).toBe('req-123');
  });

  it('creates child loggers with scoped context', () => {
    const captured: LogEntry[] = [];
    const parent = new Logger('api', 'info', (e) => captured.push(e));
    const child = parent.child('auth');

    child.info('login succeeded', { userId: 'u-1' });
    expect(captured).toHaveLength(1);
    expect(captured[0].context).toBe('api:auth');
  });

  it('redacts sensitive fields recursively', () => {
    const sanitized = redactSensitiveFields({
      email: 'alex@example.com',
      password: 'secret-password',
      nested: { token: 'jwt-abc', cardNumber: '4111111111111111', safe: 'ok' },
    });

    expect(sanitized.email).toBe('alex@example.com');
    expect(sanitized.password).toBe('[REDACTED]');
    expect((sanitized.nested as Record<string, unknown>).token).toBe('[REDACTED]');
    expect((sanitized.nested as Record<string, unknown>).cardNumber).toBe('[REDACTED]');
    expect((sanitized.nested as Record<string, unknown>).safe).toBe('ok');
  });
});
