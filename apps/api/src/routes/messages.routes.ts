import { Router } from 'express';
import { UserRoleType } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth';
import { createNotification, emitComplaintEvent, notifyDepartmentUsers } from '../services/notification.service';
import { sanitizeText } from '../utils/crypto';
import { created, fail, ok } from '../utils/response';

export const messagesRouter = Router();

messagesRouter.get('/:complaintId', requireAuth, async (req, res, next) => {
  try {
    const complaintId = String(req.params.complaintId);
    const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
    if (!complaint) return fail(res, 404, 'NOT_FOUND', 'Complaint not found.');

    const u = req.user!;
    const allowed =
      u.primaryRole === UserRoleType.SUPER_ADMIN ||
      (u.primaryRole === UserRoleType.DISTRICT_ADMIN && complaint.districtId === u.districtId) ||
      (u.primaryRole === UserRoleType.AUTHORITY &&
        complaint.districtId === u.districtId &&
        complaint.departmentId === u.departmentId) ||
      complaint.citizenId === u.id;

    if (!allowed) return fail(res, 403, 'FORBIDDEN', 'Unauthorized.');

    const messages = await prisma.complaintMessage.findMany({
      where: {
        complaintId,
        ...(u.primaryRole === UserRoleType.CITIZEN ? { isInternal: false } : {}),
      },
      include: { sender: { select: { id: true, primaryRole: true, profile: { select: { fullName: true } } } } },
      orderBy: { createdAt: 'asc' },
    });
    return ok(res, messages);
  } catch (err) {
    next(err);
  }
});

messagesRouter.post('/:complaintId', requireAuth, async (req, res, next) => {
  try {
    const complaintId = String(req.params.complaintId);
    const schema = z.object({
      message: z.string().trim().min(1).max(2000),
      isInternal: z.boolean().optional().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Message text is required.');

    const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
    if (!complaint) return fail(res, 404, 'NOT_FOUND', 'Complaint not found.');

    const u = req.user!;
    const allowed =
      u.primaryRole === UserRoleType.SUPER_ADMIN ||
      (u.primaryRole === UserRoleType.DISTRICT_ADMIN && complaint.districtId === u.districtId) ||
      (u.primaryRole === UserRoleType.AUTHORITY &&
        complaint.districtId === u.districtId &&
        complaint.departmentId === u.departmentId) ||
      complaint.citizenId === u.id;

    if (!allowed) return fail(res, 403, 'FORBIDDEN', 'Unauthorized.');

    const isInternal = u.primaryRole === UserRoleType.CITIZEN ? false : parsed.data.isInternal;
    const msg = await prisma.complaintMessage.create({
      data: {
        complaintId,
        senderId: u.id,
        message: sanitizeText(parsed.data.message),
        isInternal,
      },
      include: { sender: { select: { id: true, primaryRole: true, profile: { select: { fullName: true } } } } },
    });

    if (!isInternal) {
      if (u.id === complaint.citizenId && complaint.departmentId) {
        await notifyDepartmentUsers({
          districtId: complaint.districtId,
          departmentId: complaint.departmentId,
          type: 'CITIZEN_MESSAGE',
          titleEn: `New Message on ${complaint.complaintNumber}`,
          titleHi: `${complaint.complaintNumber} पर नागरिक संदेश`,
          bodyEn: parsed.data.message.slice(0, 140),
          bodyHi: parsed.data.message.slice(0, 140),
          linkUrl: `/authority/complaints/${complaint.id}`,
        });
      } else if (u.id !== complaint.citizenId) {
        await createNotification({
          userId: complaint.citizenId,
          type: 'AUTHORITY_MESSAGE',
          titleEn: `Message from Department on ${complaint.complaintNumber}`,
          titleHi: `${complaint.complaintNumber} पर विभाग का संदेश`,
          bodyEn: parsed.data.message.slice(0, 140),
          bodyHi: parsed.data.message.slice(0, 140),
          linkUrl: `/citizen/complaints/${complaint.id}`,
        });
      }
    }

    emitComplaintEvent({
      complaintId: complaint.id,
      citizenId: complaint.citizenId,
      districtId: complaint.districtId,
      departmentId: complaint.departmentId,
      event: 'complaint:message',
      payload: msg as unknown as Record<string, unknown>,
    });

    return created(res, msg);
  } catch (err) {
    next(err);
  }
});
