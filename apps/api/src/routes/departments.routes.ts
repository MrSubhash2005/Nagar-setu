import { Router } from 'express';
import { AreaType, PriorityLevel, UserRoleType, VerificationStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { created, fail, ok } from '../utils/response';

export const departmentsRouter = Router();

departmentsRouter.get('/', async (req, res, next) => {
  try {
    const districtId = req.query.districtId ? String(req.query.districtId) : undefined;
    const departments = await prisma.department.findMany({
      where: {
        ...(districtId ? { districtId } : {}),
        ...(req.query.includeInactive === 'true' ? {} : { isActive: true }),
      },
      include: {
        district: { select: { id: true, code: true, nameEn: true, nameHi: true } },
        _count: { select: { complaints: true, officers: true } },
      },
      orderBy: [{ nameEn: 'asc' }],
    });
    return ok(res, departments);
  } catch (err) {
    next(err);
  }
});

departmentsRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.departmentCategory.findMany({
      where: { isActive: true },
      orderBy: { nameEn: 'asc' },
    });
    return ok(res, categories);
  } catch (err) {
    next(err);
  }
});

departmentsRouter.get('/routing-rules', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const districtId =
      req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN
        ? req.user!.districtId!
        : req.query.districtId
        ? String(req.query.districtId)
        : undefined;

    const rules = await prisma.routingRule.findMany({
      where: districtId ? { districtId } : {},
      include: {
        district: { select: { id: true, code: true, nameEn: true } },
        category: true,
        department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
      },
      orderBy: [{ district: { nameEn: 'asc' } }, { category: { nameEn: 'asc' } }],
    });
    return ok(res, rules);
  } catch (err) {
    next(err);
  }
});

departmentsRouter.post('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const schema = z.object({
      districtId: z.string().min(1),
      parentDepartmentId: z.string().optional().nullable(),
      code: z.string().trim().min(2).max(40).toUpperCase(),
      nameEn: z.string().trim().min(2).max(160),
      nameHi: z.string().trim().min(2).max(160),
      descriptionEn: z.string().optional(),
      descriptionHi: z.string().optional(),
      officialEmail: z.string().email().optional().nullable(),
      officialPhone: z.string().optional().nullable(),
      officeAddress: z.string().optional().nullable(),
      jurisdictionScope: z.enum(['URBAN', 'RURAL', 'BOTH']).default('BOTH'),
      sourceUrl: z.string().optional().nullable(),
      verificationStatus: z.nativeEnum(VerificationStatus).default(VerificationStatus.VERIFICATION_REQUIRED),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid department payload.', parsed.error.flatten().fieldErrors);
    }

    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && req.user!.districtId !== parsed.data.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'Cannot create departments outside your district.');
    }

    const dept = await prisma.department.create({
      data: {
        ...parsed.data,
        lastVerifiedDate: parsed.data.verificationStatus === VerificationStatus.VERIFIED ? new Date() : null,
      },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'DEPARTMENT_CREATED',
      entityType: 'Department',
      entityId: dept.id,
      districtId: dept.districtId,
      metadata: { code: dept.code, nameEn: dept.nameEn },
      ipAddress: req.ip,
    });

    return created(res, dept);
  } catch (err) {
    next(err);
  }
});

departmentsRouter.patch('/:id', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) return fail(res, 404, 'NOT_FOUND', 'Department not found.');
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && existing.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const schema = z.object({
      nameEn: z.string().min(2).optional(),
      nameHi: z.string().min(2).optional(),
      officialEmail: z.string().email().optional().nullable(),
      officialPhone: z.string().optional().nullable(),
      officeAddress: z.string().optional().nullable(),
      sourceUrl: z.string().optional().nullable(),
      verificationStatus: z.nativeEnum(VerificationStatus).optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid department update.');
    }

    const updated = await prisma.department.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.verificationStatus === VerificationStatus.VERIFIED ? { lastVerifiedDate: new Date() } : {}),
      },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'DEPARTMENT_UPDATED',
      entityType: 'Department',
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

departmentsRouter.post('/categories', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const schema = z.object({
      code: z.string().trim().min(2).max(50).toUpperCase(),
      nameEn: z.string().trim().min(2),
      nameHi: z.string().trim().min(2),
      descriptionEn: z.string().optional(),
      descriptionHi: z.string().optional(),
      icon: z.string().default('FileText'),
      defaultArea: z.enum(['URBAN', 'RURAL', 'BOTH']).default('BOTH'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid category payload.');
    }

    const cat = await prisma.departmentCategory.create({ data: parsed.data });
    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'CATEGORY_CREATED',
      entityType: 'DepartmentCategory',
      entityId: cat.id,
      ipAddress: req.ip,
    });
    return created(res, cat);
  } catch (err) {
    next(err);
  }
});

departmentsRouter.put('/routing-rules', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const schema = z.object({
      districtId: z.string().min(1),
      categoryId: z.string().min(1),
      areaType: z.nativeEnum(AreaType),
      departmentId: z.string().min(1),
      notes: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid routing rule payload.');
    }

    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && parsed.data.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const rule = await prisma.routingRule.upsert({
      where: {
        districtId_categoryId_areaType: {
          districtId: parsed.data.districtId,
          categoryId: parsed.data.categoryId,
          areaType: parsed.data.areaType,
        },
      },
      update: { departmentId: parsed.data.departmentId, notes: parsed.data.notes, isActive: true },
      create: { ...parsed.data, priority: 10 },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'ROUTING_RULE_UPDATED',
      entityType: 'RoutingRule',
      entityId: rule.id,
      districtId: parsed.data.districtId,
      metadata: parsed.data,
      ipAddress: req.ip,
    });

    return ok(res, rule);
  } catch (err) {
    next(err);
  }
});

departmentsRouter.get('/sla-policies', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN, UserRoleType.AUTHORITY), async (_req, res, next) => {
  try {
    const policies = await prisma.slaPolicy.findMany({
      include: {
        district: { select: { id: true, nameEn: true, code: true } },
        department: { select: { id: true, nameEn: true, code: true } },
        category: { select: { id: true, nameEn: true, code: true } },
      },
      orderBy: { resolutionTargetDays: 'asc' },
    });
    return ok(res, policies);
  } catch (err) {
    next(err);
  }
});

departmentsRouter.post('/sla-policies', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const schema = z.object({
      districtId: z.string().optional().nullable(),
      departmentId: z.string().optional().nullable(),
      categoryId: z.string().optional().nullable(),
      priority: z.nativeEnum(PriorityLevel).default(PriorityLevel.MEDIUM),
      firstResponseHours: z.number().int().min(1).max(168),
      resolutionTargetDays: z.number().int().min(1).max(180),
      reminderThresholdPct: z.number().int().min(10).max(95).default(75),
      escalationDeptCode: z.string().default('DISTRICT_ADMIN'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid SLA policy payload.');
    }

    const policy = await prisma.slaPolicy.create({
      data: { ...parsed.data, isStatutory: false },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'SLA_POLICY_CREATED',
      entityType: 'SlaPolicy',
      entityId: policy.id,
      metadata: parsed.data,
      ipAddress: req.ip,
    });

    return created(res, policy);
  } catch (err) {
    next(err);
  }
});
