import { Request, Response, NextFunction, RequestHandler } from 'express';
import { isAppError, NotFoundError } from '../../../shared/errors/AppError';
import { createLogger } from '../../../shared/utils/logger';
import { RequestWithId } from './security';

const log = createLogger('http:error');

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError('Route', `${req.method} ${req.originalUrl}`));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const correlationId = (req as RequestWithId).requestId;

  if (isAppError(err)) {
    if (err.statusCode >= 500) {
      log.error(err.message, { code: err.code, path: req.originalUrl }, correlationId);
    } else {
      log.warn(err.message, { code: err.code, statusCode: err.statusCode, path: req.originalUrl }, correlationId);
    }
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: err.toJSON().error,
      ...(correlationId ? { requestId: correlationId } : {}),
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON request payload',
      error: { code: 'VALIDATION_ERROR', message: 'Malformed JSON request payload' },
      ...(correlationId ? { requestId: correlationId } : {}),
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal Server Error';
  const stack = err instanceof Error ? err.stack : undefined;

  log.error(message, { path: req.originalUrl }, correlationId);

  const statusCode = res.statusCode && res.statusCode >= 400 ? res.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    message,
    error: { code: 'INTERNAL_ERROR', message },
    ...(correlationId ? { requestId: correlationId } : {}),
    ...(process.env.NODE_ENV !== 'production' && stack ? { stack } : {}),
  });
}
