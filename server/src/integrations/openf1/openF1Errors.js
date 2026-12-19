import { AppError } from '../../shared/errors/appError.js';

export function mapOpenF1HttpError(status, endpoint) {
  if (status === 429) {
    return new AppError(
      503,
      'UPSTREAM_RATE_LIMITED',
      'Historical timing data is temporarily rate-limited. Please retry shortly.',
      { retryable: true, details: { endpoint, upstreamStatus: status } },
    );
  }

  if (status === 404) {
    return new AppError(
      404,
      'NOT_FOUND',
      `Requested OpenF1 resource "${endpoint}" was not found.`,
      { retryable: false, details: { endpoint, upstreamStatus: status } },
    );
  }

  if (status >= 500) {
    return new AppError(
      502,
      'UPSTREAM_UNAVAILABLE',
      'Historical timing provider is currently unavailable.',
      { retryable: true, details: { endpoint, upstreamStatus: status } },
    );
  }

  return new AppError(
    502,
    'UPSTREAM_BAD_RESPONSE',
    `Unexpected response from historical timing provider (${status}).`,
    { retryable: false, details: { endpoint, upstreamStatus: status } },
  );
}

export function mapOpenF1NetworkError(err, endpoint) {
  if (err?.name === 'AbortError') {
    return new AppError(
      504,
      'UPSTREAM_TIMEOUT',
      'Historical timing provider timed out.',
      { retryable: true, details: { endpoint } },
    );
  }

  return new AppError(
    502,
    'UPSTREAM_UNAVAILABLE',
    'Could not reach historical timing provider.',
    { retryable: true, details: { endpoint } },
  );
}
