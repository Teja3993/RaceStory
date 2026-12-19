import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.isOperational ? err.message : 'An unexpected error occurred.';
  let retryable = Boolean(err.retryable);

  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = `Invalid identifier for field "${err.path}".`;
    retryable = false;
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'A record with this unique value already exists.';
    retryable = false;
  }

  if (statusCode >= 500) {
    logger.error({ err: err.message, reqId: req.id, path: req.originalUrl }, 'Unhandled server error');
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      requestId: req.id || null,
      retryable,
      ...(env.NODE_ENV !== 'production' && err.details ? { details: err.details } : {}),
    },
  });
}
