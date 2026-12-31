import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { hashPassword, verifyPassword } from '../utils/crypto';
import { created, fail, ok } from '../utils/response';

export const usersRouter = Router();

usersRouter.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(120).optional(),
      preferredLanguage: z.enum(['en', 'hi']).optional(),
      districtId: z.string().optional(),
      address: z.string().trim().max(300).optional(),
      locality: z.string().trim().max(200).optional(),
      wardOrVillage: z.string().trim().max(200).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid profile fields.', parsed.error.flatten().fieldErrors);
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: req.user!.id },
        data: {
          ...(parsed.data.preferredLanguage ? { preferredLanguage: parsed.data.preferredLanguage } : {}),
          ...(parsed.data.districtId ? { districtId: parsed.data.districtId } : {}),
        },
      });

      await tx.userProfile.upsert({
        where: { userId: req.user!.id },
        update: {
          ...(parsed.data.fullName ? { fullName: parsed.data.fullName } : {}),
          ...(parsed.data.address !== undefined ? { address: parsed.data.address } : {}),
          ...(parsed.data.locality !== undefined ? { locality: parsed.data.locality } : {}),
          ...(parsed.data.wardOrVillage !== undefined ? { wardOrVillage: parsed.data.wardOrVillage } : {}),
        },
        create: {
          userId: req.user!.id,
          fullName: parsed.data.fullName || req.user!.fullName,
          address: parsed.data.address,
          locality: parsed.data.locality,
          wardOrVillage: parsed.data.wardOrVillage,
        },
      });
    });

    return ok(res, { updated: true }, 'Profile updated successfully.');
  } catch (err) {
    next(err);
  }
});

usersRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128).regex(/[A-Z]/).regex(/[a-z]/).regex(/\d/),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid password fields.');
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || !(await verifyPassword(user.passwordHash, parsed.data.currentPassword))) {
      return fail(res, 401, 'WRONG_PASSWORD', 'Current password is incorrect.');
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: newHash } });

    await recordAuditLog({
      actorUserId: user.id,
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: user.id,
      ipAddress: req.ip,
    });

    return ok(res, { changed: true }, 'Password updated successfully.');
  } catch (err) {
    next(err);
  }
});

usersRouter.post('/account-request', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      reason: z.string().trim().min(3).max(200),
      details: z.string().trim().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Please describe your account or privacy request.');
    }

    const report = await prisma.abuseReport.create({
      data: {
        reporterId: req.user!.id,
        targetUserId: req.user!.id,
        reason: parsed.data.reason,
        details: parsed.data.details,
        status: 'OPEN',
      },
    });
    return created(res, report, 'Your account/privacy request has been logged for administrator review.');
  } catch (err) {
    next(err);
  }
});
