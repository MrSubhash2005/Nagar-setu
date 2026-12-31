import { Router } from 'express';
import { OfficerApprovalStatus, Prisma, UserRoleType, UserStatus, VerificationStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { created, fail, ok } from '../utils/response';

export const officersRouter = Router();

officersRouter.get('/', async (req, res, next) => {
  try {
    const isAdmin =
      req.user?.primaryRole === UserRoleType.SUPER_ADMIN || req.user?.primaryRole === UserRoleType.DISTRICT_ADMIN;
    const isAuthority = req.user?.primaryRole === UserRoleType.AUTHORITY;

    const districtId = req.query.districtId ? String(req.query.districtId) : undefined;
    const departmentId = req.query.departmentId ? String(req.query.departmentId) : undefined;

    const officers = await prisma.officer.findMany({
      where: {
        ...(districtId ? { districtId } : {}),
        ...(departmentId ? { departmentId } : {}),
        ...(isAdmin ? {} : isAuthority ? {} : { isPublicDirectory: true }),
      },
      include: {
        district: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        user: isAdmin ? { select: { id: true, email: true, status: true, lastLoginAt: true } } : false,
      },
      orderBy: [{ verificationStatus: 'asc' }, { designation: 'asc' }],
    });

    // Public view strips internal employee/approval metadata; keeps sourceUrl and verificationStatus transparent!
    const sanitized = officers.map((o) => ({
      id: o.id,
      districtId: o.districtId,
      district: o.district,
      departmentId: o.departmentId,
      department: o.department,
      fullName: o.fullName,
      designation: o.designation,
      designationHi: o.designationHi,
      recordCategory: o.recordCategory,
      constituency: o.constituency,
      cadreOrService: o.cadreOrService,
      officeAddress: o.officeAddress,
      officialEmail: o.officialEmail,
      officialPhone: o.officialPhone,
      cugPhone: o.cugPhone,
      verificationStatus: o.verificationStatus,
      lastVerifiedDate: o.lastVerifiedDate,
      termNote: o.termNote,
      sourceUrl: o.sourceUrl,
      ...(isAdmin
        ? {
            verificationNotes: o.verificationNotes,
            approvalStatus: o.approvalStatus,
            employeeCode: o.employeeCode,
            recordHistory: o.recordHistory,
            user: (o as any).user,
          }
        : {}),
    }));

    return ok(res, sanitized);
  } catch (err) {
    next(err);
  }
});

officersRouter.post('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const schema = z.object({
      districtId: z.string().min(1),
      departmentId: z.string().optional().nullable(),
      fullName: z.string().optional().nullable(),
      designation: z.string().min(2),
      designationHi: z.string().optional(),
      recordCategory: z.enum(['ADMINISTRATIVE', 'ELECTED_MP', 'ELECTED_MLA', 'DEPARTMENT_HEAD']).default('ADMINISTRATIVE'),
      constituency: z.string().optional().nullable(),
      cadreOrService: z.string().optional().nullable(),
      officeAddress: z.string().optional(),
      officialEmail: z.string().email().optional().nullable(),
      officialPhone: z.string().optional().nullable(),
      cugPhone: z.string().optional().nullable(),
      sourceUrl: z.string().url().optional().nullable(),
      verificationStatus: z.nativeEnum(VerificationStatus).default(VerificationStatus.VERIFICATION_REQUIRED),
      verificationNotes: z.string().optional(),
      termNote: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid officer directory payload.', parsed.error.flatten().fieldErrors);
    }

    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && parsed.data.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const officer = await prisma.officer.create({
      data: {
        ...parsed.data,
        approvalStatus: OfficerApprovalStatus.DIRECTORY_ONLY,
        lastVerifiedDate: parsed.data.verificationStatus === VerificationStatus.VERIFIED ? new Date() : null,
        recordHistory: [
          {
            timestamp: new Date().toISOString(),
            actorId: req.user!.id,
            event: 'CREATED_BY_ADMIN',
            sourceUrl: parsed.data.sourceUrl,
          },
        ] as Prisma.InputJsonValue,
      },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'OFFICER_RECORD_CREATED',
      entityType: 'Officer',
      entityId: officer.id,
      districtId: officer.districtId,
      ipAddress: req.ip,
    });

    return created(res, officer);
  } catch (err) {
    next(err);
  }
});

officersRouter.patch('/:id', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.officer.findUnique({ where: { id } });
    if (!existing) return fail(res, 404, 'NOT_FOUND', 'Officer record not found.');

    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && existing.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const schema = z.object({
      fullName: z.string().optional().nullable(),
      designation: z.string().optional(),
      designationHi: z.string().optional(),
      recordCategory: z.enum(['ADMINISTRATIVE', 'ELECTED_MP', 'ELECTED_MLA', 'DEPARTMENT_HEAD', 'AUTHORITY_USER']).optional(),
      constituency: z.string().optional().nullable(),
      departmentId: z.string().optional().nullable(),
      officeAddress: z.string().optional().nullable(),
      officialEmail: z.string().email().optional().nullable(),
      officialPhone: z.string().optional().nullable(),
      cugPhone: z.string().optional().nullable(),
      sourceUrl: z.string().optional().nullable(),
      verificationStatus: z.nativeEnum(VerificationStatus).optional(),
      verificationNotes: z.string().optional().nullable(),
      termNote: z.string().optional().nullable(),
      approvalStatus: z.nativeEnum(OfficerApprovalStatus).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid officer update payload.');
    }

    const prevHistory = Array.isArray(existing.recordHistory) ? existing.recordHistory : [];
    const newHistory = [
      ...prevHistory,
      {
        timestamp: new Date().toISOString(),
        actorId: req.user!.id,
        event: 'UPDATED_BY_ADMIN',
        changes: parsed.data,
      },
    ];

    const updated = await prisma.$transaction(async (tx) => {
      const off = await tx.officer.update({
        where: { id },
        data: {
          ...parsed.data,
          ...(parsed.data.verificationStatus === VerificationStatus.VERIFIED ? { lastVerifiedDate: new Date() } : {}),
          recordHistory: newHistory as Prisma.InputJsonValue,
        },
      });

      // Synchronize linked User status if approvalStatus changed!
      if (existing.userId && parsed.data.approvalStatus) {
        let userStatus: UserStatus | undefined;
        if (parsed.data.approvalStatus === OfficerApprovalStatus.APPROVED) userStatus = UserStatus.ACTIVE;
        else if (parsed.data.approvalStatus === OfficerApprovalStatus.SUSPENDED) userStatus = UserStatus.SUSPENDED;
        else if (parsed.data.approvalStatus === OfficerApprovalStatus.REVOKED) userStatus = UserStatus.REVOKED;

        if (userStatus) {
          await tx.user.update({ where: { id: existing.userId }, data: { status: userStatus } });
          if (userStatus !== UserStatus.ACTIVE) {
            await tx.session.updateMany({ where: { userId: existing.userId, revokedAt: null }, data: { revokedAt: new Date() } });
          }
        }
      }

      // If department transferred
      if (existing.userId && parsed.data.departmentId) {
        await tx.user.update({ where: { id: existing.userId }, data: { departmentId: parsed.data.departmentId } });
      }

      return off;
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'OFFICER_RECORD_UPDATED',
      entityType: 'Officer',
      entityId: id,
      districtId: existing.districtId,
      metadata: parsed.data,
      ipAddress: req.ip,
    });

    return ok(res, updated);
  } catch (err) {
    next(err);
  }
});
