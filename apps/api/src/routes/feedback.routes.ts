import { Router } from 'express';
import { ComplaintStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { notifyDepartmentUsers } from '../services/notification.service';
import { sanitizeText } from '../utils/crypto';
import { created, fail, ok } from '../utils/response';

export const feedbackRouter = Router();

feedbackRouter.get('/tourism/:placeId', async (req, res, next) => {
  try {
    const tourismPlaceId = String(req.params.placeId);
    const reviews = await prisma.feedback.findMany({
      where: { tourismPlaceId, isVerifiedUser: true },
      include: { user: { select: { id: true, profile: { select: { fullName: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    return ok(res, reviews);
  } catch (err) {
    next(err);
  }
});

feedbackRouter.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const items = await prisma.feedback.findMany({
      where: { userId: req.user!.id },
      include: {
        complaint: { select: { id: true, complaintNumber: true, title: true, status: true } },
        tourismPlace: { select: { id: true, nameEn: true, nameHi: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return ok(res, items);
  } catch (err) {
    next(err);
  }
});

feedbackRouter.post('/complaint/:complaintId', requireAuth, async (req, res, next) => {
  try {
    const complaintId = String(req.params.complaintId);
    const schema = z.object({
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().max(1500).optional(),
      isSatisfied: z.boolean(),
      incompleteResolution: z.boolean().optional().default(false),
      reopenRequested: z.boolean().optional().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Please provide rating (1-5) and satisfaction status.');
    }

    const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
    if (!complaint || complaint.citizenId !== req.user!.id) {
      return fail(res, 404, 'COMPLAINT_NOT_FOUND', 'Complaint not found in your account.');
    }

    if (
      complaint.status !== ComplaintStatus.RESOLVED &&
      complaint.status !== ComplaintStatus.CITIZEN_FEEDBACK &&
      complaint.status !== ComplaintStatus.CLOSED
    ) {
      return fail(res, 400, 'NOT_RESOLVED_YET', 'Feedback can be submitted once the complaint is resolved.');
    }

    const nextStatus = parsed.data.reopenRequested
      ? ComplaintStatus.REOPENED
      : parsed.data.isSatisfied
      ? ComplaintStatus.CLOSED
      : ComplaintStatus.CITIZEN_FEEDBACK;

    const feedback = await prisma.$transaction(async (tx) => {
      const fb = await tx.feedback.upsert({
        where: { complaintId },
        update: {
          rating: parsed.data.rating,
          comment: parsed.data.comment ? sanitizeText(parsed.data.comment) : null,
          isSatisfied: parsed.data.isSatisfied,
          incompleteResolution: parsed.data.incompleteResolution,
          reopenRequested: parsed.data.reopenRequested,
          isVerifiedUser: true,
        },
        create: {
          complaintId,
          userId: req.user!.id,
          rating: parsed.data.rating,
          comment: parsed.data.comment ? sanitizeText(parsed.data.comment) : null,
          isSatisfied: parsed.data.isSatisfied,
          incompleteResolution: parsed.data.incompleteResolution,
          reopenRequested: parsed.data.reopenRequested,
          isVerifiedUser: true,
        },
      });

      await tx.complaint.update({
        where: { id: complaintId },
        data: {
          status: nextStatus,
          ...(nextStatus === ComplaintStatus.CLOSED ? { closedAt: new Date() } : {}),
        },
      });

      await tx.complaintStatusHistory.create({
        data: {
          complaintId,
          previousStatus: complaint.status,
          newStatus: nextStatus,
          actorId: req.user!.id,
          departmentId: complaint.departmentId,
          remarks: parsed.data.reopenRequested
            ? `Citizen requested reopen (${parsed.data.rating}/5): ${parsed.data.comment || 'Incomplete resolution'}`
            : `Citizen feedback submitted (${parsed.data.rating}/5)`,
        },
      });

      return fb;
    });

    if (parsed.data.reopenRequested && complaint.departmentId) {
      await notifyDepartmentUsers({
        districtId: complaint.districtId,
        departmentId: complaint.departmentId,
        type: 'COMPLAINT_REOPENED',
        titleEn: `Reopen Requested: ${complaint.complaintNumber}`,
        titleHi: `पुनः खोलने का अनुरोध: ${complaint.complaintNumber}`,
        bodyEn: parsed.data.comment || 'Citizen reported incomplete resolution.',
        bodyHi: parsed.data.comment || 'नागरिक ने अधूरे समाधान की रिपोर्ट की है।',
        linkUrl: `/authority/complaints/${complaint.id}`,
      });
    }

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: parsed.data.reopenRequested ? 'COMPLAINT_REOPENED' : 'FEEDBACK_SUBMITTED',
      entityType: 'Feedback',
      entityId: feedback.id,
      districtId: complaint.districtId,
      ipAddress: req.ip,
    });

    return created(res, feedback, parsed.data.reopenRequested ? 'Complaint reopened and department notified.' : 'Thank you for your verified feedback.');
  } catch (err) {
    next(err);
  }
});

feedbackRouter.post('/tourism/:placeId', requireAuth, async (req, res, next) => {
  try {
    const tourismPlaceId = String(req.params.placeId);
    const schema = z.object({
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(3).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Rating (1-5) and comment required.');

    const place = await prisma.tourismPlace.findUnique({ where: { id: tourismPlaceId } });
    if (!place) return fail(res, 404, 'NOT_FOUND', 'Tourism place not found.');

    const fb = await prisma.feedback.create({
      data: {
        tourismPlaceId,
        userId: req.user!.id,
        rating: parsed.data.rating,
        comment: sanitizeText(parsed.data.comment),
        isVerifiedUser: true,
      },
      include: { user: { select: { id: true, profile: { select: { fullName: true } } } } },
    });

    return created(res, fb, 'Verified review posted.');
  } catch (err) {
    next(err);
  }
});
