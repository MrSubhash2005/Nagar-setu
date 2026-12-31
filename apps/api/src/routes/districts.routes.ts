import { Router } from 'express';
import { UserRoleType, VerificationStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { created, fail, ok } from '../utils/response';

export const divisionsRouter = Router();
export const districtsRouter = Router();
export const locationsRouter = Router();

divisionsRouter.get('/', async (_req, res, next) => {
  try {
    const divisions = await prisma.administrativeDivision.findMany({
      orderBy: { nameEn: 'asc' },
      include: { _count: { select: { districts: true } } },
    });
    return ok(res, divisions);
  } catch (err) {
    next(err);
  }
});

districtsRouter.get('/', async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true' &&
      (req.user?.primaryRole === UserRoleType.SUPER_ADMIN || req.user?.primaryRole === UserRoleType.DISTRICT_ADMIN);

    const districts = await prisma.district.findMany({
      where: includeInactive ? {} : { isActive: true },
      include: {
        division: true,
        _count: {
          select: {
            tehsils: true,
            blocks: true,
            departments: true,
            officers: true,
            tourismPlaces: true,
            complaints: true,
          },
        },
      },
      orderBy: { nameEn: 'asc' },
    });
    return ok(res, districts);
  } catch (err) {
    next(err);
  }
});

districtsRouter.get('/:slugOrId', async (req, res, next) => {
  try {
    const param = String(req.params.slugOrId);
    const district = await prisma.district.findFirst({
      where: { OR: [{ slug: param }, { id: param }, { code: param.toUpperCase() }] },
      include: {
        division: true,
        tehsils: { orderBy: { nameEn: 'asc' } },
        blocks: { orderBy: { nameEn: 'asc' } },
        wards: { orderBy: { wardNumber: 'asc' } },
        gramPanchayats: { orderBy: { nameEn: 'asc' } },
        departments: { where: { isActive: true }, orderBy: { nameEn: 'asc' } },
        officers: {
          where: { isPublicDirectory: true },
          include: { department: { select: { id: true, code: true, nameEn: true, nameHi: true } } },
          orderBy: { designation: 'asc' },
        },
        tourismPlaces: {
          include: { images: true },
          orderBy: { nameEn: 'asc' },
        },
        infoSources: true,
      },
    });

    if (!district) {
      return fail(res, 404, 'DISTRICT_NOT_FOUND', 'District not found.');
    }

    const [totalComplaints, resolvedComplaints] = await Promise.all([
      prisma.complaint.count({ where: { districtId: district.id, isArchived: false } }),
      prisma.complaint.count({
        where: { districtId: district.id, isArchived: false, status: { in: ['RESOLVED', 'CITIZEN_FEEDBACK', 'CLOSED'] } },
      }),
    ]);

    return ok(res, {
      ...district,
      stats: {
        totalComplaints,
        resolvedComplaints,
        pendingComplaints: Math.max(0, totalComplaints - resolvedComplaints),
      },
    });
  } catch (err) {
    next(err);
  }
});

districtsRouter.post('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const schema = z.object({
      code: z.string().trim().min(2).max(10).toUpperCase(),
      slug: z.string().trim().min(2).max(60).toLowerCase(),
      nameEn: z.string().trim().min(2).max(120),
      nameHi: z.string().trim().min(2).max(120),
      divisionId: z.string().min(1),
      urbanLocalBodyName: z.string().optional(),
      urbanLocalBodyType: z.string().optional(),
      introEn: z.string().min(5),
      introHi: z.string().min(5),
      historyEn: z.string().min(5),
      historyHi: z.string().min(5),
      officialPortalUrl: z.string().url(),
      municipalPortalUrl: z.string().optional(),
      collectorateAddress: z.string().optional(),
      dmEmail: z.string().optional(),
      dmPhone: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid district payload.', parsed.error.flatten().fieldErrors);
    }

    const district = await prisma.district.create({
      data: {
        ...parsed.data,
        verificationStatus: VerificationStatus.VERIFICATION_REQUIRED,
      },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'DISTRICT_CREATED',
      entityType: 'District',
      entityId: district.id,
      districtId: district.id,
      metadata: { code: district.code, nameEn: district.nameEn },
      ipAddress: req.ip,
    });

    return created(res, district, 'District created successfully.');
  } catch (err) {
    next(err);
  }
});

districtsRouter.patch('/:id', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && req.user!.districtId !== id) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'You can only manage your assigned district.');
    }

    const schema = z.object({
      nameEn: z.string().min(2).optional(),
      nameHi: z.string().min(2).optional(),
      isActive: z.boolean().optional(),
      introEn: z.string().optional(),
      introHi: z.string().optional(),
      dmEmail: z.string().optional(),
      dmPhone: z.string().optional(),
      cdoEmail: z.string().optional(),
      cdoPhone: z.string().optional(),
      verificationStatus: z.nativeEnum(VerificationStatus).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid district update payload.');
    }

    const updated = await prisma.district.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.verificationStatus === VerificationStatus.VERIFIED ? { lastVerifiedDate: new Date() } : {}),
      },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'DISTRICT_UPDATED',
      entityType: 'District',
      entityId: updated.id,
      districtId: updated.id,
      metadata: parsed.data,
      ipAddress: req.ip,
    });

    return ok(res, updated, 'District updated.');
  } catch (err) {
    next(err);
  }
});

districtsRouter.post('/:id/subunits', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const districtId = String(req.params.id);
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && req.user!.districtId !== districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const schema = z.object({
      type: z.enum(['tehsil', 'block', 'ward', 'gram_panchayat']),
      nameEn: z.string().trim().min(1),
      nameHi: z.string().trim().min(1),
      wardNumber: z.string().optional(),
      tehsilId: z.string().optional(),
      blockId: z.string().optional(),
      sourceUrl: z.string().optional(),
      verificationStatus: z.nativeEnum(VerificationStatus).default(VerificationStatus.VERIFICATION_REQUIRED),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid subunit payload.');
    }

    let createdRecord: unknown;
    if (parsed.data.type === 'tehsil') {
      createdRecord = await prisma.tehsil.create({
        data: { districtId, nameEn: parsed.data.nameEn, nameHi: parsed.data.nameHi, sourceUrl: parsed.data.sourceUrl, verificationStatus: parsed.data.verificationStatus },
      });
    } else if (parsed.data.type === 'block') {
      createdRecord = await prisma.block.create({
        data: { districtId, tehsilId: parsed.data.tehsilId, nameEn: parsed.data.nameEn, nameHi: parsed.data.nameHi, sourceUrl: parsed.data.sourceUrl, verificationStatus: parsed.data.verificationStatus },
      });
    } else if (parsed.data.type === 'ward') {
      createdRecord = await prisma.ward.create({
        data: { districtId, wardNumber: parsed.data.wardNumber || parsed.data.nameEn, nameEn: parsed.data.nameEn, nameHi: parsed.data.nameHi, sourceUrl: parsed.data.sourceUrl, verificationStatus: parsed.data.verificationStatus },
      });
    } else {
      createdRecord = await prisma.gramPanchayat.create({
        data: { districtId, tehsilId: parsed.data.tehsilId, blockId: parsed.data.blockId, nameEn: parsed.data.nameEn, nameHi: parsed.data.nameHi, sourceUrl: parsed.data.sourceUrl, verificationStatus: parsed.data.verificationStatus },
      });
    }

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'DISTRICT_SUBUNIT_ADDED',
      entityType: parsed.data.type,
      districtId,
      metadata: parsed.data,
      ipAddress: req.ip,
    });

    return created(res, createdRecord);
  } catch (err) {
    next(err);
  }
});

districtsRouter.get('/:id/export', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const districtId = String(req.params.id);
    const data = await prisma.district.findUnique({
      where: { id: districtId },
      include: { division: true, tehsils: true, blocks: true, wards: true, gramPanchayats: true, departments: true },
    });
    if (!data) return fail(res, 404, 'NOT_FOUND', 'District not found.');

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'DISTRICT_DATA_EXPORTED',
      entityType: 'District',
      entityId: districtId,
      districtId,
      ipAddress: req.ip,
    });

    return ok(res, data);
  } catch (err) {
    next(err);
  }
});

locationsRouter.get('/:districtId', async (req, res, next) => {
  try {
    const districtId = String(req.params.districtId);
    const [tehsils, blocks, wards, gramPanchayats] = await Promise.all([
      prisma.tehsil.findMany({ where: { districtId }, orderBy: { nameEn: 'asc' } }),
      prisma.block.findMany({ where: { districtId }, orderBy: { nameEn: 'asc' } }),
      prisma.ward.findMany({ where: { districtId }, orderBy: { wardNumber: 'asc' } }),
      prisma.gramPanchayat.findMany({ where: { districtId }, orderBy: { nameEn: 'asc' } }),
    ]);

    return ok(res, { tehsils, blocks, wards, gramPanchayats });
  } catch (err) {
    next(err);
  }
});
