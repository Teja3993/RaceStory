import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/appError.js';
import { AUTH_COOKIE_NAME } from '../../middleware/requireAuth.js';
import { User } from './user.model.js';

const registerSchema = z.object({
  email: z.string().trim().email().max(254),
  displayName: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

function setAuthCookie(res, user) {
  const token = jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      displayName: user.displayName,
    },
    env.JWT_SECRET,
    { expiresIn: '7d' },
  );

  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function serializeUser(user) {
  return {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
  };
}

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Please provide a valid name, email, and password (8+ chars).', {
        details: parsed.error.issues,
      });
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      throw new AppError(409, 'CONFLICT', 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await User.create({
      email,
      displayName: parsed.data.displayName,
      passwordHash,
    });

    setAuthCookie(res, user);
    res.status(201).json({ user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Please provide a valid email and password.', {
        details: parsed.error.issues,
      });
    }

    const email = parsed.data.email.toLowerCase();
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    setAuthCookie(res, user);
    res.status(200).json({ user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
  res.status(200).json({ status: 'signed_out' });
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Account no longer exists.');
    }
    res.status(200).json({ user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
}
