import { NextFunction, Request, Response } from 'express';
import { UserRoleType, UserStatus } from '@prisma/client';
import rateLimit from 'express-rate-limit';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { sha256 } from '../utils/crypto';
import { fail } from '../utils/response';

export interface AuthenticatedUser {
  id: string;
  email: string;
  mobile: string | null;
  primaryRole: UserRoleType;
  status: UserStatus;
  preferredLanguage: string;
  districtId: string | null;
  departmentId: string | null;
  fullName: string;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function attachSession(req: Request, _res: Response, next: NextFunction) {
  try {
    const rawToken = req.cookies?.ns_session || req.header('x-session-token');
    if (!rawToken) return next();

    const tokenHash = sha256(String(rawToken));
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: { user: { include: { profile: true } } },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return next();
    }

    if (session.user.status !== UserStatus.ACTIVE) {
      return next();
    }

    req.user = {
      id: session.user.id,
      email: session.user.email,
      mobile: session.user.mobile,
      primaryRole: session.user.primaryRole,
      status: session.user.status,
      preferredLanguage: session.user.preferredLanguage,
      districtId: session.user.districtId,
      departmentId: session.user.departmentId,
      fullName: session.user.profile?.fullName || session.user.email,
      sessionId: session.id,
    };

    // Update lastSeenAt opportunistically (every >5 min)
    if (Date.now() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
      prisma.session
        .update({ where: { id: session.id }, data: { lastSeenAt: new Date() } })
        .catch(() => {});
    }

    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return fail(res, 401, 'UNAUTHORIZED', 'Authentication is required to access this resource.');
  }
  next();
}

export function requireRole(...roles: UserRoleType[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return fail(res, 401, 'UNAUTHORIZED', 'Authentication is required.');
    }
    if (!roles.includes(req.user.primaryRole)) {
      return fail(res, 403, 'FORBIDDEN', 'You do not have permission to perform this action.');
    }
    next();
  };
}

/**
 * CSRF protection via Origin/Referer check + optional custom header on cookie-authenticated mutations.
 */
export function csrfOriginGuard(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const origin = req.header('origin');
  const allowedOrigins = new Set([
    env.FRONTEND_URL,
    env.BACKEND_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
  ]);
  if (origin && !allowedOrigins.has(origin)) {
    return fail(res, 403, 'CSRF_ORIGIN_BLOCKED', 'Cross-origin request rejected by CSRF policy.');
  }
  next();
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    return fail(res, 429, 'RATE_LIMIT_EXCEEDED', 'Too many authentication attempts. Please try again later.');
  },
});

export const adminLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 12,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    return fail(res, 429, 'ADMIN_RATE_LIMIT_EXCEEDED', 'Too many admin login attempts. Please wait 15 minutes.');
  },
});
