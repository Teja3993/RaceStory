import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../shared/errors/appError.js';

export const AUTH_COOKIE_NAME = 'rs_token';

export function requireAuth(req, _res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required. Please sign in.'));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = {
      id: payload.sub,
      email: payload.email,
      displayName: payload.displayName,
    };
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Session expired or invalid. Please sign in again.'));
  }
}
