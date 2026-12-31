import { Router } from 'express';
import { OfficerApprovalStatus, UserRoleType, UserStatus } from '@prisma/client';
import { z } from 'zod';
import { registerCitizenSchema, loginSchema } from '@nagar-setu/shared';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { adminLoginRateLimiter, authRateLimiter, requireAuth } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { createCaptchaChallenge, verifyCaptchaToken } from '../services/captcha.service';
import { buildBilingualEmail, CONFIRMATION_EMAIL_NOTICE_EN, dispatchEmail } from '../services/email.service';
import { generateSecureToken, hashPassword, sha256, verifyPassword } from '../utils/crypto';
import { created, fail, ok } from '../utils/response';

export const authRouter = Router();

function setSessionCookie(res: any, rawToken: string, rememberMe: boolean) {
  const maxAgeMs = (rememberMe ? 14 * 24 : 24) * 60 * 60 * 1000;
  res.cookie('ns_session', rawToken, {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeMs,
  });
}

function clearSessionCookie(res: any) {
  res.clearCookie('ns_session', {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

async function createSessionForUser(params: {
  userId: string;
  rememberMe: boolean;
  ipAddress?: string;
  userAgent?: string;
}) {
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256(rawToken);
  const hours = params.rememberMe ? 24 * 14 : 24;
  const expiresAt = new Date(Date.now() + hours * 3600 * 1000);

  const session = await prisma.session.create({
    data: {
      userId: params.userId,
      tokenHash,
      rememberMe: params.rememberMe,
      expiresAt,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
    },
  });

  return { rawToken, session };
}

authRouter.get('/captcha-challenge', (_req, res) => {
  return ok(res, createCaptchaChallenge());
});

authRouter.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = registerCitizenSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Please check your registration details.', parsed.error.flatten().fieldErrors);
    }

    const captcha = await verifyCaptchaToken(parsed.data.captchaToken, req.ip);
    if (!captcha.valid) {
      return fail(res, captcha.reason === 'CAPTCHA_MISSING' ? 400 : 403, captcha.reason || 'CAPTCHA_FAILED', 'CAPTCHA verification failed.');
    }

    const emailNormalized = parsed.data.email.toLowerCase();
    const existingEmail = await prisma.user.findUnique({ where: { email: emailNormalized } });
    if (existingEmail) {
      return fail(res, 409, 'EMAIL_ALREADY_EXISTS', 'An account with this email address already exists.');
    }

    const existingMobile = await prisma.user.findUnique({ where: { mobile: parsed.data.mobile } });
    if (existingMobile) {
      return fail(res, 409, 'MOBILE_ALREADY_EXISTS', 'An account with this mobile number already exists.');
    }

    const district = await prisma.district.findUnique({ where: { id: parsed.data.districtId } });
    if (!district || !district.isActive) {
      return fail(res, 400, 'INVALID_DISTRICT', 'Selected district is unavailable.');
    }

    const citizenRole = await prisma.role.findUnique({ where: { name: 'CITIZEN' } });
    const passwordHash = await hashPassword(parsed.data.password);
    const verifyRawToken = generateSecureToken(24);
    const verifyTokenHash = sha256(verifyRawToken);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email: emailNormalized,
          mobile: parsed.data.mobile,
          passwordHash,
          primaryRole: UserRoleType.CITIZEN,
          status: UserStatus.PENDING_VERIFICATION,
          preferredLanguage: parsed.data.preferredLanguage,
          districtId: district.id,
          profile: {
            create: {
              fullName: parsed.data.fullName,
              address: parsed.data.address ?? null,
            },
          },
        },
        include: { profile: true },
      });

      if (citizenRole) {
        await tx.userRole.create({
          data: {
            userId: createdUser.id,
            roleId: citizenRole.id,
            districtId: district.id,
          },
        });
      }

      await tx.emailVerificationToken.create({
        data: {
          userId: createdUser.id,
          tokenHash: verifyTokenHash,
          expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
        },
      });

      return createdUser;
    });

    const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${verifyRawToken}`;
    const emailPayload = buildBilingualEmail({
      templateKey: 'EMAIL_VERIFICATION',
      language: parsed.data.preferredLanguage,
      data: { verifyUrl },
    });

    const emailResult = await dispatchEmail({
      recipientEmail: user.email,
      recipientType: 'CITIZEN',
      language: parsed.data.preferredLanguage,
      templateKey: 'EMAIL_VERIFICATION',
      ...emailPayload,
      idempotencyKey: `verify:${user.id}:${verifyTokenHash.slice(0, 12)}`,
      metadata: env.NODE_ENV !== 'production' ? { devVerifyToken: verifyRawToken } : undefined,
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: 'CITIZEN_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      districtId: district.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return created(
      res,
      {
        userId: user.id,
        email: user.email,
        status: user.status,
        emailDeliveryStatus: emailResult.status,
        emailNotice: CONFIRMATION_EMAIL_NOTICE_EN,
        requiresEmailVerification: true,
        devVerificationUrl: verifyUrl,
        devVerificationToken: verifyRawToken,
      },
      `Account created. ${CONFIRMATION_EMAIL_NOTICE_EN}`
    );
  } catch (err) {
    next(err);
  }
});

authRouter.post('/verify-email', async (req, res, next) => {
  try {
    const schema = z.object({ token: z.string().min(10) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'INVALID_TOKEN', 'Verification token is invalid.');
    }

    const tokenHash = sha256(parsed.data.token);
    const record = await prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      return fail(res, 400, 'TOKEN_EXPIRED_OR_USED', 'Email verification link has expired or was already used.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.user.update({
        where: { id: record.userId },
        data: {
          emailVerifiedAt: new Date(),
          status: record.user.status === UserStatus.PENDING_VERIFICATION ? UserStatus.ACTIVE : record.user.status,
        },
      });
    });

    await recordAuditLog({
      actorUserId: record.userId,
      action: 'EMAIL_VERIFIED',
      entityType: 'User',
      entityId: record.userId,
      ipAddress: req.ip,
    });

    return ok(res, { verified: true }, 'Email ownership verified successfully. You may now log in.');
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid login request.', parsed.error.flatten().fieldErrors);
    }

    const captcha = await verifyCaptchaToken(parsed.data.captchaToken, req.ip);
    if (!captcha.valid) {
      return fail(res, captcha.reason === 'CAPTCHA_MISSING' ? 400 : 403, captcha.reason || 'CAPTCHA_FAILED', 'CAPTCHA verification failed.');
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { mobile: parsed.data.identifier.trim() }],
      },
      include: {
        profile: true,
        officerRecord: true,
        district: { select: { id: true, code: true, nameEn: true, nameHi: true, slug: true } },
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      },
    });

    if (!user) {
      await recordAuditLog({
        action: 'LOGIN_FAILED',
        entityType: 'User',
        metadata: { identifier, reason: 'NOT_FOUND' },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid credentials.');
    }

    if (user.primaryRole === UserRoleType.SUPER_ADMIN || user.primaryRole === UserRoleType.DISTRICT_ADMIN) {
      return fail(res, 403, 'USE_ADMIN_LOGIN', 'Administrators must sign in through the dedicated /admin/login portal.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return fail(res, 429, 'ACCOUNT_TEMP_LOCKED', 'Too many failed login attempts. Try again shortly.');
    }

    const validPwd = await verifyPassword(user.passwordHash, parsed.data.password);
    if (!validPwd) {
      const nextAttempts = user.failedLoginAttempts + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil: nextAttempts >= 5 ? new Date(Date.now() + 10 * 60 * 1000) : null,
        },
      });
      await recordAuditLog({
        actorUserId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'User',
        entityId: user.id,
        metadata: { reason: 'WRONG_PASSWORD', attempts: nextAttempts },
        ipAddress: req.ip,
      });
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid email/mobile or password.');
    }

    if (user.status === UserStatus.PENDING_VERIFICATION) {
      return fail(res, 403, 'EMAIL_NOT_VERIFIED', 'Please verify your email address before logging in.');
    }
    if (user.status === UserStatus.PENDING_APPROVAL) {
      return fail(res, 403, 'APPROVAL_PENDING', 'Your authority registration is awaiting administrator approval.');
    }
    if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.REVOKED) {
      return fail(res, 403, 'ACCOUNT_DISABLED', 'Your account has been suspended or revoked by an administrator.');
    }
    if (user.primaryRole === UserRoleType.AUTHORITY) {
      if (!user.officerRecord || user.officerRecord.approvalStatus !== OfficerApprovalStatus.APPROVED) {
        return fail(res, 403, 'AUTHORITY_NOT_APPROVED', 'Authority account is not approved for dashboard access.');
      }
      if (!user.districtId || !user.departmentId) {
        return fail(res, 403, 'MISSING_JURISDICTION', 'Authority district and department assignment are required.');
      }
    }

    const { rawToken, session } = await createSessionForUser({
      userId: user.id,
      rememberMe: parsed.data.rememberMe,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    setSessionCookie(res, rawToken, parsed.data.rememberMe);

    await recordAuditLog({
      actorUserId: user.id,
      action: 'USER_LOGIN',
      entityType: 'Session',
      entityId: session.id,
      districtId: user.districtId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return ok(res, {
      user: {
        id: user.id,
        email: user.email,
        mobile: user.mobile,
        primaryRole: user.primaryRole,
        preferredLanguage: user.preferredLanguage,
        fullName: user.profile?.fullName || user.email,
        district: user.district,
        department: user.department,
      },
      sessionId: session.id,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Dedicated Authority Login gateway: enforces ACTIVE status, APPROVED officer verification,
 * valid District & Department jurisdiction binding, and Role/Permissions check.
 */
authRouter.post('/authority/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid authority login request.', parsed.error.flatten().fieldErrors);
    }

    const captcha = await verifyCaptchaToken(parsed.data.captchaToken, req.ip);
    if (!captcha.valid) {
      return fail(res, captcha.reason === 'CAPTCHA_MISSING' ? 400 : 403, captcha.reason || 'CAPTCHA_FAILED', 'CAPTCHA verification failed.');
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: identifier },
      include: {
        profile: true,
        officerRecord: true,
        district: { select: { id: true, code: true, nameEn: true, nameHi: true, slug: true } },
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        userRoles: { include: { role: { include: { permissions: true } } } },
      },
    });

    if (!user || user.primaryRole !== UserRoleType.AUTHORITY) {
      await recordAuditLog({
        action: 'AUTHORITY_LOGIN_FAILED',
        entityType: 'User',
        metadata: { email: identifier, reason: 'NOT_AUTHORITY_ACCOUNT' },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid verified Authority credentials.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return fail(res, 429, 'ACCOUNT_TEMP_LOCKED', 'Too many failed attempts. Please try again later.');
    }

    const validPwd = await verifyPassword(user.passwordHash, parsed.data.password);
    if (!validPwd) {
      const nextAttempts = user.failedLoginAttempts + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil: nextAttempts >= 5 ? new Date(Date.now() + 10 * 60 * 1000) : null,
        },
      });
      await recordAuditLog({
        actorUserId: user.id,
        action: 'AUTHORITY_LOGIN_FAILED',
        entityType: 'User',
        entityId: user.id,
        districtId: user.districtId,
        metadata: { reason: 'WRONG_PASSWORD', attempts: nextAttempts },
        ipAddress: req.ip,
      });
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid official email or password.');
    }

    if (user.status !== UserStatus.ACTIVE) {
      return fail(
        res,
        403,
        'AUTHORITY_ACCOUNT_INACTIVE',
        user.status === UserStatus.PENDING_VERIFICATION
          ? 'Please complete account activation from your single-use activation link first.'
          : 'Authority account is not active or has been suspended/revoked.'
      );
    }

    if (!user.officerRecord || user.officerRecord.approvalStatus !== OfficerApprovalStatus.APPROVED) {
      return fail(res, 403, 'AUTHORITY_NOT_APPROVED', 'Your official verification has not been approved by an Administrator.');
    }

    if (!user.districtId || !user.departmentId || !user.district || !user.department) {
      return fail(res, 403, 'MISSING_JURISDICTION', 'Assigned district and department binding are missing.');
    }

    const permissions = Array.from(
      new Set(user.userRoles.flatMap((ur) => ur.role.permissions.map((p) => p.code)))
    );

    const { rawToken, session } = await createSessionForUser({
      userId: user.id,
      rememberMe: parsed.data.rememberMe,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    setSessionCookie(res, rawToken, parsed.data.rememberMe);

    await recordAuditLog({
      actorUserId: user.id,
      action: 'AUTHORITY_LOGIN',
      entityType: 'Session',
      entityId: session.id,
      districtId: user.districtId,
      metadata: { departmentId: user.departmentId, permissionsCount: permissions.length },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return ok(res, {
      user: {
        id: user.id,
        email: user.email,
        mobile: user.mobile,
        primaryRole: user.primaryRole,
        preferredLanguage: user.preferredLanguage,
        fullName: user.profile?.fullName || user.officerRecord.fullName,
        designation: user.officerRecord.designation,
        district: user.district,
        department: user.department,
        permissions,
      },
      sessionId: session.id,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/admin/login', adminLoginRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid admin login request.');
    }

    const captcha = await verifyCaptchaToken(parsed.data.captchaToken, req.ip);
    if (!captcha.valid) {
      return fail(res, captcha.reason === 'CAPTCHA_MISSING' ? 400 : 403, captcha.reason || 'CAPTCHA_FAILED', 'CAPTCHA verification failed.');
    }

    const identifier = parsed.data.identifier.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: identifier },
      include: {
        profile: true,
        district: { select: { id: true, code: true, nameEn: true, nameHi: true, slug: true } },
      },
    });

    if (
      !user ||
      (user.primaryRole !== UserRoleType.SUPER_ADMIN && user.primaryRole !== UserRoleType.DISTRICT_ADMIN)
    ) {
      await recordAuditLog({
        action: 'ADMIN_LOGIN_FAILED',
        entityType: 'User',
        metadata: { email: identifier, reason: 'NOT_ADMIN' },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return fail(res, 401, 'INVALID_ADMIN_CREDENTIALS', 'Invalid administrator credentials.');
    }

    if (user.status !== UserStatus.ACTIVE) {
      return fail(res, 403, 'ADMIN_DISABLED', 'Administrator account is inactive.');
    }

    const validPwd = await verifyPassword(user.passwordHash, parsed.data.password);
    if (!validPwd) {
      await recordAuditLog({
        actorUserId: user.id,
        action: 'ADMIN_LOGIN_FAILED',
        entityType: 'User',
        entityId: user.id,
        metadata: { reason: 'WRONG_PASSWORD' },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      return fail(res, 401, 'INVALID_ADMIN_CREDENTIALS', 'Invalid administrator credentials.');
    }

    const { rawToken, session } = await createSessionForUser({
      userId: user.id,
      rememberMe: false,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    setSessionCookie(res, rawToken, false);

    await recordAuditLog({
      actorUserId: user.id,
      action: 'ADMIN_LOGIN',
      entityType: 'Session',
      entityId: session.id,
      districtId: user.districtId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return ok(res, {
      user: {
        id: user.id,
        email: user.email,
        primaryRole: user.primaryRole,
        preferredLanguage: user.preferredLanguage,
        fullName: user.profile?.fullName || 'Platform Administrator',
        district: user.district,
      },
      sessionId: session.id,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/forgot-password', authRateLimiter, async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email(), captchaToken: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Valid email and CAPTCHA are required.');
    }

    const captcha = await verifyCaptchaToken(parsed.data.captchaToken, req.ip);
    if (!captcha.valid) {
      return fail(res, 403, captcha.reason || 'CAPTCHA_FAILED', 'CAPTCHA verification failed.');
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    let devResetToken: string | undefined;

    if (user && user.status === UserStatus.ACTIVE && user.primaryRole !== UserRoleType.SUPER_ADMIN) {
      const rawToken = generateSecureToken(24);
      const tokenHash = sha256(rawToken);
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${rawToken}`;
      const emailPayload = buildBilingualEmail({
        templateKey: 'PASSWORD_RESET',
        language: (user.preferredLanguage as 'en' | 'hi') || 'en',
        data: { resetUrl },
      });

      await dispatchEmail({
        recipientEmail: user.email,
        recipientType: 'CITIZEN',
        language: (user.preferredLanguage as 'en' | 'hi') || 'en',
        templateKey: 'PASSWORD_RESET',
        ...emailPayload,
        idempotencyKey: `pwd-reset:${user.id}:${tokenHash.slice(0, 12)}`,
      });

      devResetToken = rawToken;

      await recordAuditLog({
        actorUserId: user.id,
        action: 'PASSWORD_RESET_REQUESTED',
        entityType: 'User',
        entityId: user.id,
        ipAddress: req.ip,
      });
    }

    return ok(
      res,
      {
        requested: true,
        emailNotice: CONFIRMATION_EMAIL_NOTICE_EN,
        ...(devResetToken ? { devResetToken } : {}),
      },
      `Password reset link prepared. ${CONFIRMATION_EMAIL_NOTICE_EN}`
    );
  } catch (err) {
    next(err);
  }
});

authRouter.post('/reset-password', authRateLimiter, async (req, res, next) => {
  try {
    const schema = z.object({
      token: z.string().min(10),
      newPassword: z
        .string()
        .min(8)
        .max(128)
        .regex(/[A-Z]/)
        .regex(/[a-z]/)
        .regex(/\d/),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Provide a valid token and strong password (8+ chars with upper, lower, digit).');
    }

    const tokenHash = sha256(parsed.data.token);
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      return fail(res, 400, 'TOKEN_EXPIRED_OR_USED', 'Password reset token is invalid or expired.');
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash: newHash } });
      await tx.session.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    });

    await recordAuditLog({
      actorUserId: record.userId,
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: record.userId,
      ipAddress: req.ip,
    });

    return ok(res, { reset: true }, 'Password has been reset and existing sessions were revoked.');
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    if (req.user?.sessionId) {
      await prisma.session.update({
        where: { id: req.user.sessionId },
        data: { revokedAt: new Date() },
      });
      await recordAuditLog({
        actorUserId: req.user.id,
        action: 'USER_LOGOUT',
        entityType: 'Session',
        entityId: req.user.sessionId,
        ipAddress: req.ip,
      });
    }
    clearSessionCookie(res);
    return ok(res, { loggedOut: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        profile: true,
        district: { select: { id: true, code: true, nameEn: true, nameHi: true, slug: true } },
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      },
    });
    if (!user) return fail(res, 404, 'USER_NOT_FOUND', 'User record missing.');

    return ok(res, {
      id: user.id,
      email: user.email,
      mobile: user.mobile,
      primaryRole: user.primaryRole,
      preferredLanguage: user.preferredLanguage,
      fullName: user.profile?.fullName || user.email,
      address: user.profile?.address,
      district: user.district,
      department: user.department,
      sessionId: req.user!.sessionId,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/sessions', requireAuth, async (req, res, next) => {
  try {
    const sessions = await prisma.session.findMany({
      where: { userId: req.user!.id, revokedAt: null, expiresAt: { gt: new Date() } },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        rememberMe: true,
        lastSeenAt: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { lastSeenAt: 'desc' },
    });
    return ok(
      res,
      sessions.map((s) => ({ ...s, isCurrent: s.id === req.user!.sessionId }))
    );
  } catch (err) {
    next(err);
  }
});

authRouter.delete('/sessions/:id', requireAuth, async (req, res, next) => {
  try {
    const target = await prisma.session.findUnique({ where: { id: String(req.params.id) } });
    if (!target || target.userId !== req.user!.id) {
      return fail(res, 404, 'SESSION_NOT_FOUND', 'Active session not found.');
    }
    await prisma.session.update({ where: { id: target.id }, data: { revokedAt: new Date() } });
    if (target.id === req.user!.sessionId) {
      clearSessionCookie(res);
    }
    return ok(res, { revoked: true });
  } catch (err) {
    next(err);
  }
});

/**
 * Change password from authenticated dashboard (Super Admin / Citizen / Authority).
 * Always verifies current Argon2id hash and revokes other active sessions.
 */
authRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const schema = z
      .object({
        currentPassword: z.string().min(1),
        newPassword: z
          .string()
          .min(6)
          .max(128)
          .regex(/[A-Z]/, 'Include at least one uppercase letter')
          .regex(/[a-z]/, 'Include at least one lowercase letter')
          .regex(/\d/, 'Include at least one digit'),
        confirmPassword: z.string(),
      })
      .refine((d) => d.newPassword === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Provide current password and matching new strong password.', parsed.error.flatten().fieldErrors);
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return fail(res, 404, 'USER_NOT_FOUND', 'Account not found.');

    if (user.primaryRole !== UserRoleType.SUPER_ADMIN && parsed.data.newPassword.length < 8) {
      return fail(res, 400, 'VALIDATION_ERROR', 'New password must be at least 8 characters long.');
    }

    const validCurrent = await verifyPassword(user.passwordHash, parsed.data.currentPassword);
    if (!validCurrent) {
      return fail(res, 401, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.');
    }

    const nextHash = await hashPassword(parsed.data.newPassword);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { passwordHash: nextHash } });
      await tx.session.updateMany({
        where: { userId: user.id, id: { not: req.user!.sessionId }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: user.id,
      districtId: user.districtId,
      ipAddress: req.ip,
    });

    return ok(res, { updated: true }, 'Password changed successfully. Other active sessions were signed out.');
  } catch (err) {
    next(err);
  }
});
