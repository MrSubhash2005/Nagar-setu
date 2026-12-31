import { Router } from 'express';
import { UserRoleType, VerificationStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { created, fail, ok } from '../utils/response';

export const tourismRouter = Router();

tourismRouter.get('/', async (req, res, next) => {
  try {
    const districtId = req.query.districtId ? String(req.query.districtId) : undefined;
    const places = await prisma.tourismPlace.findMany({
      where: districtId ? { districtId } : {},
      include: {
        district: { select: { id: true, code: true, slug: true, nameEn: true, nameHi: true } },
        images: true,
        feedback: {
          where: { isVerifiedUser: true },
          include: { user: { select: { profile: { select: { fullName: true } } } } },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { nameEn: 'asc' },
    });
    return ok(res, places);
  } catch (err) {
    next(err);
  }
});

tourismRouter.post('/', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const schema = z.object({
      districtId: z.string().min(1),
      nameEn: z.string().min(2),
      nameHi: z.string().min(2),
      category: z.string().min(2),
      descriptionEn: z.string().min(10),
      descriptionHi: z.string().min(10),
      address: z.string().optional(),
      openingHours: z.string().optional(),
      officialSourceUrl: z.string().url().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid tourism entry.');

    const place = await prisma.tourismPlace.create({
      data: {
        ...parsed.data,
        verificationStatus: VerificationStatus.VERIFIED,
        lastVerifiedDate: new Date(),
      },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'TOURISM_PLACE_CREATED',
      entityType: 'TourismPlace',
      entityId: place.id,
      districtId: place.districtId,
      ipAddress: req.ip,
    });

    return created(res, place);
  } catch (err) {
    next(err);
  }
});

tourismRouter.patch('/:id', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.tourismPlace.findUnique({ where: { id } });
    if (!existing) return fail(res, 404, 'NOT_FOUND', 'Tourism place not found.');
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && existing.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const schema = z.object({
      nameEn: z.string().min(2).optional(),
      nameHi: z.string().min(2).optional(),
      category: z.string().min(2).optional(),
      descriptionEn: z.string().min(10).optional(),
      descriptionHi: z.string().min(10).optional(),
      address: z.string().optional().nullable(),
      openingHours: z.string().optional().nullable(),
      officialSourceUrl: z.string().optional().nullable(),
      verificationStatus: z.nativeEnum(VerificationStatus).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid tourism update payload.');

    const updated = await prisma.tourismPlace.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.verificationStatus === VerificationStatus.VERIFIED ? { lastVerifiedDate: new Date() } : {}),
      },
      include: { images: true },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'TOURISM_PLACE_UPDATED',
      entityType: 'TourismPlace',
      entityId: id,
      districtId: existing.districtId,
      ipAddress: req.ip,
    });

    return ok(res, updated);
  } catch (err) {
    next(err);
  }
});

tourismRouter.post('/:id/images', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const place = await prisma.tourismPlace.findUnique({ where: { id } });
    if (!place) return fail(res, 404, 'NOT_FOUND', 'Tourism place not found.');

    const schema = z.object({
      imageUrl: z.string().min(4),
      captionEn: z.string().optional(),
      captionHi: z.string().optional(),
      attribution: z.string().min(2),
      licenseInfo: z.string().min(2),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Image URL, attribution, and license info are required.');

    const img = await prisma.tourismImage.create({
      data: {
        tourismPlaceId: id,
        imageUrl: parsed.data.imageUrl,
        captionEn: parsed.data.captionEn,
        captionHi: parsed.data.captionHi,
        attribution: parsed.data.attribution,
        licenseInfo: parsed.data.licenseInfo,
      },
    });

    return created(res, img);
  } catch (err) {
    next(err);
  }
});

tourismRouter.delete('/:id', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.tourismPlace.findUnique({ where: { id } });
    if (!existing) return fail(res, 404, 'NOT_FOUND', 'Tourism place not found.');
    await prisma.tourismPlace.delete({ where: { id } });
    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'TOURISM_PLACE_DELETED',
      entityType: 'TourismPlace',
      entityId: id,
      districtId: existing.districtId,
      ipAddress: req.ip,
    });
    return ok(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});
