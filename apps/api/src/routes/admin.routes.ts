import { Router } from 'express';
import { Prisma, UserRoleType, UserStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { getIntegrationStatus } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { getAiHealth } from '../services/ai.service';
import { attemptEmailDelivery, CONFIRMATION_EMAIL_NOTICE_EN } from '../services/email.service';
import { fail, ok } from '../utils/response';

export const adminRouter = Router();
export const reportsRouter = Router();
export const settingsRouter = Router();
export const auditRouter = Router();

// Public aggregated anonymized transparency statistics
reportsRouter.get('/public', async (req, res, next) => {
  try {
    const districtId = req.query.districtId ? String(req.query.districtId) : undefined;
    const baseWhere: Prisma.ComplaintWhereInput = { isArchived: false, ...(districtId ? { districtId } : {}) };

    const [totalComplaints, resolvedComplaints, pendingComplaints, inProgressComplaints, escalatedComplaints, districtCount, departmentCount, blockCount, districts, departments, statusGroups] =
      await Promise.all([
        prisma.complaint.count({ where: baseWhere }),
        prisma.complaint.count({ where: { ...baseWhere, status: { in: ['RESOLVED', 'CITIZEN_FEEDBACK', 'CLOSED'] } } }),
        prisma.complaint.count({ where: { ...baseWhere, status: { in: ['SUBMITTED', 'RECEIVED', 'ASSIGNED', 'AWAITING_INFORMATION'] } } }),
        prisma.complaint.count({ where: { ...baseWhere, status: 'IN_PROGRESS' } }),
        prisma.complaint.count({ where: { ...baseWhere, isEscalated: true } }),
        prisma.district.count({ where: { isActive: true } }),
        prisma.department.count({ where: { isActive: true } }),
        prisma.block.count(),
        prisma.district.findMany({
          where: { isActive: true },
          select: {
            id: true,
            code: true,
            nameEn: true,
            nameHi: true,
            _count: { select: { complaints: true } },
          },
          orderBy: { nameEn: 'asc' },
        }),
        prisma.department.groupBy({
          by: ['code', 'nameEn', 'nameHi'],
          _count: { id: true },
        }),
        prisma.complaint.groupBy({
          by: ['status'],
          where: baseWhere,
          _count: { id: true },
        }),
      ]);

    const resolvedRows = await prisma.complaint.findMany({
      where: { ...baseWhere, resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
      take: 500,
    });
    const avgResolutionDays =
      resolvedRows.length > 0
        ? Number(
            (
              resolvedRows.reduce((sum, r) => sum + ((r.resolvedAt!.getTime() - r.createdAt.getTime()) / (1000 * 3600 * 24)), 0) /
              resolvedRows.length
            ).toFixed(2)
          )
        : 0;

    return ok(res, {
      totals: {
        totalComplaints,
        resolvedComplaints,
        pendingComplaints,
        inProgressComplaints,
        escalatedComplaints,
        districtCount,
        departmentCount,
        blockCount,
        avgResolutionDays,
      },
      byDistrict: districts.map((d) => ({
        id: d.id,
        code: d.code,
        nameEn: d.nameEn,
        nameHi: d.nameHi,
        complaints: d._count.complaints,
      })),
      byStatus: statusGroups.map((s) => ({ status: s.status, count: s._count.id })),
      departmentCatalogCount: departments.length,
    });
  } catch (err) {
    next(err);
  }
});

// Authorized Admin CSV/JSON Report Export
reportsRouter.get('/export', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const where: Prisma.ComplaintWhereInput =
      req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN
        ? { districtId: req.user!.districtId! }
        : req.query.districtId
        ? { districtId: String(req.query.districtId) }
        : {};

    const complaints = await prisma.complaint.findMany({
      where,
      include: {
        district: { select: { code: true, nameEn: true } },
        department: { select: { code: true, nameEn: true } },
        category: { select: { code: true, nameEn: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 2000,
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'AUTHORIZED_REPORT_EXPORTED',
      entityType: 'Report',
      districtId: req.user!.districtId,
      metadata: { recordCount: complaints.length },
      ipAddress: req.ip,
    });

    if (req.query.format === 'csv') {
      const header = 'ComplaintNumber,District,Department,Category,AreaType,Status,Priority,IsOverdue,CreatedAt,ResolvedAt\n';
      const rows = complaints
        .map(
          (c) =>
            `${c.complaintNumber},"${c.district.nameEn}","${c.department?.nameEn || 'Unrouted'}","${c.category.nameEn}",${c.areaType},${c.status},${c.priority},${c.isOverdue},${c.createdAt.toISOString()},${c.resolvedAt?.toISOString() || ''}`
        )
        .join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="nagar-setu-complaints-report.csv"');
      return res.send(header + rows);
    }

    return ok(res, complaints);
  } catch (err) {
    next(err);
  }
});

// Admin Overview Dashboard
adminRouter.get('/overview', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const districtScope =
      req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && req.user!.districtId
        ? { districtId: req.user!.districtId }
        : {};

    const [
      totalCitizens,
      totalAuthorities,
      pendingApprovals,
      totalDistricts,
      totalDepartments,
      totalComplaints,
      newComplaints,
      pendingComplaints,
      inProgressComplaints,
      resolvedComplaints,
      escalatedComplaints,
      overdueComplaints,
      unroutedComplaints,
      recentAudit,
      aiHealth,
      aiRecommendationsCount,
    ] = await Promise.all([
      prisma.user.count({ where: { primaryRole: UserRoleType.CITIZEN, ...districtScope } }),
      prisma.user.count({ where: { primaryRole: UserRoleType.AUTHORITY, status: UserStatus.ACTIVE, ...districtScope } }),
      prisma.officer.count({ where: { approvalStatus: 'PENDING_APPROVAL', ...districtScope } }),
      prisma.district.count({ where: { isActive: true } }),
      prisma.department.count({ where: { isActive: true, ...districtScope } }),
      prisma.complaint.count({ where: { isArchived: false, ...districtScope } }),
      prisma.complaint.count({ where: { status: 'SUBMITTED', ...districtScope } }),
      prisma.complaint.count({ where: { status: { in: ['RECEIVED', 'ASSIGNED', 'AWAITING_INFORMATION'] }, ...districtScope } }),
      prisma.complaint.count({ where: { status: 'IN_PROGRESS', ...districtScope } }),
      prisma.complaint.count({ where: { status: { in: ['RESOLVED', 'CITIZEN_FEEDBACK', 'CLOSED'] }, ...districtScope } }),
      prisma.complaint.count({ where: { isEscalated: true, ...districtScope } }),
      prisma.complaint.count({ where: { isOverdue: true, status: { notIn: ['RESOLVED', 'CLOSED'] }, ...districtScope } }),
      prisma.complaint.count({ where: { needsRoutingReview: true, ...districtScope } }),
      prisma.auditLog.findMany({
        where: districtScope,
        include: { actor: { select: { email: true, primaryRole: true } } },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      getAiHealth(),
      prisma.aiRecommendation.count(),
    ]);

    return ok(res, {
      kpis: {
        totalCitizens,
        totalAuthorities,
        pendingApprovals,
        totalDistricts,
        totalDepartments,
        totalComplaints,
        newComplaints,
        pendingComplaints,
        inProgressComplaints,
        resolvedComplaints,
        escalatedComplaints,
        overdueComplaints,
        unroutedComplaints,
      },
      recentAudit,
      aiHealth,
      aiRecommendationsCount,
      integrations: getIntegrationStatus(),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/citizens', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const q = req.query.q ? String(req.query.q).trim() : undefined;
    const where: Prisma.UserWhereInput = {
      primaryRole: UserRoleType.CITIZEN,
      ...(req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN ? { districtId: req.user!.districtId } : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' } },
              { mobile: { contains: q } },
              { profile: { fullName: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const citizens = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        mobile: true,
        status: true,
        preferredLanguage: true,
        createdAt: true,
        lastLoginAt: true,
        district: { select: { id: true, nameEn: true, code: true } },
        profile: { select: { fullName: true, address: true } },
        _count: { select: { complaintsSubmitted: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return ok(res, citizens);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:id/status', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const schema = z.object({
      status: z.enum(['ACTIVE', 'SUSPENDED', 'REVOKED']),
      reason: z.string().min(3).max(400),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Valid status and reason required.');

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return fail(res, 404, 'USER_NOT_FOUND', 'User not found.');
    if (target.id === req.user!.id) return fail(res, 400, 'SELF_ACTION_BLOCKED', 'Cannot suspend your own administrator account.');
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && target.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id }, data: { status: parsed.data.status as UserStatus } });
      if (parsed.data.status !== 'ACTIVE') {
        await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      if (target.primaryRole === UserRoleType.AUTHORITY) {
        await tx.officer.updateMany({
          where: { userId: id },
          data: {
            approvalStatus:
              parsed.data.status === 'ACTIVE'
                ? 'APPROVED'
                : parsed.data.status === 'SUSPENDED'
                ? 'SUSPENDED'
                : 'REVOKED',
          },
        });
      }
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: parsed.data.status === 'ACTIVE' ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
      entityType: 'User',
      entityId: id,
      districtId: target.districtId,
      metadata: parsed.data,
      ipAddress: req.ip,
    });

    return ok(res, { updated: true, status: parsed.data.status });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/roles-permissions', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (_req, res, next) => {
  try {
    const [roles, activeSessionsCount, pendingAuthReqCount] = await Promise.all([
      prisma.role.findMany({
        include: {
          permissions: { orderBy: { code: 'asc' } },
          _count: { select: { userRoles: true } },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.session.count({ where: { revokedAt: null, expiresAt: { gt: new Date() } } }),
      prisma.authorityAccessRequest.count({ where: { verificationStatus: { in: ['PENDING', 'UNDER_REVIEW'] } } }),
    ]);

    return ok(res, {
      roles,
      securityPosture: {
        passwordHashing: 'Argon2id',
        sessionStorage: 'HTTP-only Cookie + SHA-256 DB Hash',
        csrfProtection: 'Origin/Referer Validation + SameSite Cookies',
        activeSessionsCount,
        pendingAuthorityVerifications: pendingAuthReqCount,
        integrations: getIntegrationStatus(),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/email-logs', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (_req, res, next) => {
  try {
    const logs = await prisma.emailDeliveryLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return ok(res, logs);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/email-logs/:id/retry', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const logId = String(req.params.id);
    const result = await attemptEmailDelivery(logId);
    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'ADMIN_EMAIL_RETRIED',
      entityType: 'EmailDeliveryLog',
      entityId: logId,
      metadata: { status: result.status, error: result.error ?? null },
      ipAddress: req.ip,
    });
    return ok(
      res,
      {
        id: result.id,
        status: result.status,
        sent: false,
        noticeMode: 'PENDING_RESEND_DOMAIN',
        notice: CONFIRMATION_EMAIL_NOTICE_EN,
        error: null,
      },
      CONFIRMATION_EMAIL_NOTICE_EN
    );
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/abuse-reports', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (_req, res, next) => {
  try {
    const reports = await prisma.abuseReport.findMany({
      include: {
        reporter: { select: { email: true } },
        targetUser: { select: { email: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return ok(res, reports);
  } catch (err) {
    next(err);
  }
});

// Public settings + CMS
settingsRouter.get('/public', async (_req, res, next) => {
  try {
    const [settings, cms] = await Promise.all([
      prisma.platformSetting.findMany({ where: { isPublic: true } }),
      prisma.cmsContent.findMany({ where: { isPublished: true }, orderBy: { sortOrder: 'asc' } }),
    ]);
    return ok(res, { settings, cms });
  } catch (err) {
    next(err);
  }
});

settingsRouter.get('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (_req, res, next) => {
  try {
    const [settings, cms, integrations] = await Promise.all([
      prisma.platformSetting.findMany({ orderBy: { key: 'asc' } }),
      prisma.cmsContent.findMany({ orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }] }),
      Promise.resolve(getIntegrationStatus()),
    ]);
    return ok(res, { settings, cms, integrations });
  } catch (err) {
    next(err);
  }
});

settingsRouter.put('/:key', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const key = String(req.params.key);
    const value = req.body?.value;
    if (value === undefined) return fail(res, 400, 'VALIDATION_ERROR', 'Setting value is required.');

    const updated = await prisma.platformSetting.upsert({
      where: { key },
      update: { value: value as Prisma.InputJsonValue },
      create: {
        key,
        value: value as Prisma.InputJsonValue,
        category: String(req.body?.category || 'general'),
        isPublic: Boolean(req.body?.isPublic),
      },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'SYSTEM_SETTING_UPDATED',
      entityType: 'PlatformSetting',
      entityId: key,
      metadata: { key },
      ipAddress: req.ip,
    });

    return ok(res, updated);
  } catch (err) {
    next(err);
  }
});

settingsRouter.put('/cms/:key', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const key = String(req.params.key);
    const schema = z.object({
      section: z.string().min(2),
      titleEn: z.string().min(1),
      titleHi: z.string().min(1),
      bodyEn: z.string().min(1),
      bodyHi: z.string().min(1),
      isPublished: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid CMS content.');

    const updated = await prisma.cmsContent.upsert({
      where: { key },
      update: parsed.data,
      create: { key, ...parsed.data },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'CMS_CONTENT_UPDATED',
      entityType: 'CmsContent',
      entityId: key,
      ipAddress: req.ip,
    });

    return ok(res, updated);
  } catch (err) {
    next(err);
  }
});

// Immutable Append-Only Audit Logs (read-only route; no DELETE/UPDATE exposed!)
auditRouter.get('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 30)));
    const action = req.query.action ? String(req.query.action) : undefined;
    const where: Prisma.AuditLogWhereInput = {
      ...(req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN ? { districtId: req.user!.districtId } : {}),
      ...(action ? { action: { contains: action, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          actor: { select: { id: true, email: true, primaryRole: true, profile: { select: { fullName: true } } } },
          district: { select: { code: true, nameEn: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return ok(res, items, undefined, { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    next(err);
  }
});
