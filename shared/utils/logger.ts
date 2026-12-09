export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  context: string;
  message: string;
  correlationId?: string;
  meta?: Record<string, unknown>;
}

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const REDACTED_KEYS = new Set(['password', 'passwordhash', 'token', 'secret', 'authorization', 'cardnumber', 'cvc']);

export function redactSensitiveFields(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      result[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = redactSensitiveFields(value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }
  return result;
}

export class Logger {
  private readonly context: string;
  private readonly minLevel: LogLevel;
  private readonly sink: (entry: LogEntry) => void;

  constructor(
    context: string = 'app',
    minLevel: LogLevel = (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test' ? 'error' : 'info'),
    sink?: (entry: LogEntry) => void
  ) {
    this.context = context;
    this.minLevel = minLevel;
    this.sink = sink ?? Logger.defaultSink;
  }

  private static defaultSink(entry: LogEntry): void {
    const line = JSON.stringify(entry);
    if (entry.level === 'error') {
      console.error(line);
    } else if (entry.level === 'warn') {
      console.warn(line);
    } else {
      console.log(line);
    }
  }

  public child(subContext: string): Logger {
    return new Logger(`${this.context}:${subContext}`, this.minLevel, this.sink);
  }

  private emit(level: LogLevel, message: string, meta?: Record<string, unknown>, correlationId?: string): void {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[this.minLevel]) return;
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      context: this.context,
      message,
      ...(correlationId ? { correlationId } : {}),
      ...(meta ? { meta: redactSensitiveFields(meta) } : {}),
    };
    this.sink(entry);
  }

  public debug(message: string, meta?: Record<string, unknown>, correlationId?: string): void {
    this.emit('debug', message, meta, correlationId);
  }

  public info(message: string, meta?: Record<string, unknown>, correlationId?: string): void {
    this.emit('info', message, meta, correlationId);
  }

  public warn(message: string, meta?: Record<string, unknown>, correlationId?: string): void {
    this.emit('warn', message, meta, correlationId);
  }

  public error(message: string, meta?: Record<string, unknown>, correlationId?: string): void {
    this.emit('error', message, meta, correlationId);
  }
}

export function createLogger(context: string, minLevel?: LogLevel): Logger {
  return new Logger(context, minLevel);
}
