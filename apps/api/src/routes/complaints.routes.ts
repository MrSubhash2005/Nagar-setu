import { Router } from 'express';
import { ComplaintStatus, PriorityLevel, Prisma, UserRoleType } from '@prisma/client';
import { z } from 'zod';
import { createComplaintSchema } from '@nagar-setu/shared';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';
import { recordAuditLog } from '../services/audit.service';
import { generateDistrictComplaintNumber } from '../services/complaintId.service';
import { buildBilingualEmail, CONFIRMATION_EMAIL_NOTICE_EN, dispatchEmail } from '../services/email.service';
import { createNotification, emitComplaintEvent, notifyDepartmentUsers } from '../services/notification.service';
import { resolveComplaintRouting } from '../services/routing.service';
import { generateSecureToken, sanitizeText } from '../utils/crypto';
import { created, fail, ok } from '../utils/response';

export const complaintsRouter = Router();
export const assignmentsRouter = Router();
export const statusHistoryRouter = Router();

function canAccessComplaint(
  user: Express.Request['user'],
  complaint: { citizenId: string; districtId: string; departmentId: string | null }
): boolean {
  if (!user) return false;
  if (user.primaryRole === UserRoleType.SUPER_ADMIN) return true;
  if (user.primaryRole === UserRoleType.DISTRICT_ADMIN) return complaint.districtId === user.districtId;
  if (user.primaryRole === UserRoleType.AUTHORITY) {
    return complaint.districtId === user.districtId && complaint.departmentId === user.departmentId;
  }
  return complaint.citizenId === user.id;
}

// Public anonymized tracking lookup by Complaint ID (no personal citizen info!)
complaintsRouter.get('/track/:complaintNumber', async (req, res, next) => {
  try {
    const complaintNumber = String(req.params.complaintNumber).trim().toUpperCase();
    const complaint = await prisma.complaint.findUnique({
      where: { complaintNumber },
      include: {
        district: { select: { code: true, nameEn: true, nameHi: true } },
        department: { select: { code: true, nameEn: true, nameHi: true } },
        category: { select: { code: true, nameEn: true, nameHi: true } },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            previousStatus: true,
            newStatus: true,
            remarks: true,
            createdAt: true,
            department: { select: { nameEn: true, nameHi: true } },
          },
        },
      },
    });

    if (!complaint) {
      return fail(res, 404, 'COMPLAINT_NOT_FOUND', `No complaint found with ID "${complaintNumber}".`);
    }

    const suppliedToken = typeof req.query.access === 'string' ? req.query.access.trim() : '';
    if (suppliedToken && suppliedToken !== complaint.trackingAccessToken) {
      return fail(res, 403, 'INVALID_TRACKING_TOKEN', 'Tracking access token is invalid or has been revoked.');
    }

    const tokenMatched = Boolean(suppliedToken && complaint.trackingAccessToken && suppliedToken === complaint.trackingAccessToken);
    const sessionAuthorized = canAccessComplaint(req.user, complaint);
    if (!tokenMatched && !sessionAuthorized) {
      return fail(
        res,
        401,
        'TRACKING_TOKEN_REQUIRED',
        'A secure tracking access token from your confirmation email or an authorised signed-in session is required to view complaint details.'
      );
    }

    return ok(res, {
      complaintNumber: complaint.complaintNumber,
      title: complaint.title,
      locality: complaint.locality,
      areaType: complaint.areaType,
      status: complaint.status,
      priority: complaint.priority,
      isOverdue: complaint.isOverdue,
      isEscalated: complaint.isEscalated,
      slaDueAt: complaint.slaDueAt,
      createdAt: complaint.createdAt,
      resolvedAt: complaint.resolvedAt,
      district: complaint.district,
      department: complaint.department,
      category: complaint.category,
      statusHistory: complaint.statusHistory,
      authorizedLinkVerified: tokenMatched,
    });
  } catch (err) {
    next(err);
  }
});

complaintsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = req.user!;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const status = req.query.status ? (String(req.query.status) as ComplaintStatus) : undefined;
    const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
    const search = req.query.q ? String(req.query.q).trim() : undefined;
    const overdueOnly = req.query.overdue === 'true';
    const unroutedOnly = req.query.unrouted === 'true';

    const where: Prisma.ComplaintWhereInput = {
      isArchived: req.query.archived === 'true' && user.primaryRole === UserRoleType.SUPER_ADMIN ? true : false,
      ...(status ? { status } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(overdueOnly ? { isOverdue: true } : {}),
      ...(unroutedOnly ? { needsRoutingReview: true } : {}),
      ...(search
        ? {
            OR: [
              { complaintNumber: { contains: search, mode: 'insensitive' } },
              { title: { contains: search, mode: 'insensitive' } },
              { locality: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    if (user.primaryRole === UserRoleType.CITIZEN) {
      where.citizenId = user.id;
    } else if (user.primaryRole === UserRoleType.AUTHORITY) {
      where.districtId = user.districtId || '__NONE__';
      where.departmentId = user.departmentId || '__NONE__';
    } else if (user.primaryRole === UserRoleType.DISTRICT_ADMIN) {
      where.districtId = user.districtId || '__NONE__';
    } else {
      if (req.query.districtId) where.districtId = String(req.query.districtId);
      if (req.query.departmentId) where.departmentId = String(req.query.departmentId);
    }

    const [items, total] = await Promise.all([
      prisma.complaint.findMany({
        where,
        include: {
          district: { select: { id: true, code: true, nameEn: true, nameHi: true } },
          department: { select: { id: true, code: true, nameEn: true, nameHi: true } },
          category: { select: { id: true, code: true, nameEn: true, nameHi: true, icon: true } },
          assignments: {
            where: { isActive: true },
            include: { assignedTo: { select: { id: true, email: true, profile: { select: { fullName: true } } } } },
          },
          _count: { select: { attachments: true, messages: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.complaint.count({ where }),
    ]);

    return ok(res, items, undefined, {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
});

complaintsRouter.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const complaint = await prisma.complaint.findFirst({
      where: { OR: [{ id }, { complaintNumber: id.toUpperCase() }] },
      include: {
        citizen: { select: { id: true, email: true, mobile: true, profile: { select: { fullName: true } } } },
        district: true,
        department: true,
        category: true,
        tehsil: true,
        block: true,
        ward: true,
        gramPanchayat: true,
        slaPolicy: true,
        attachments: { orderBy: { createdAt: 'asc' } },
        assignments: {
          include: {
            assignedTo: { select: { id: true, email: true, profile: { select: { fullName: true, designation: true } } } },
            assignedBy: { select: { id: true, profile: { select: { fullName: true } } } },
          },
          orderBy: { assignedAt: 'desc' },
        },
        statusHistory: {
          include: {
            actor: { select: { id: true, primaryRole: true, profile: { select: { fullName: true } } } },
            department: { select: { id: true, nameEn: true, nameHi: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        messages: {
          include: {
            sender: { select: { id: true, primaryRole: true, profile: { select: { fullName: true } } } },
          },
          orderBy: { createdAt: 'asc' },
        },
        feedback: true,
        escalations: {
          include: {
            fromDepartment: { select: { nameEn: true, nameHi: true } },
            toDepartment: { select: { nameEn: true, nameHi: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!complaint) return fail(res, 404, 'COMPLAINT_NOT_FOUND', 'Complaint not found.');
    if (!canAccessComplaint(req.user, complaint)) {
      return fail(res, 403, 'FORBIDDEN_COMPLAINT_ACCESS', 'You are not authorised to view this complaint.');
    }

    // Filter internal remarks if citizen
    const messages =
      req.user!.primaryRole === UserRoleType.CITIZEN
        ? complaint.messages.filter((m) => !m.isInternal)
        : complaint.messages;

    return ok(res, { ...complaint, messages });
  } catch (err) {
    next(err);
  }
});

complaintsRouter.post('/', requireAuth, requireRole(UserRoleType.CITIZEN, UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const parsed = createComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Please check all required complaint fields.', parsed.error.flatten().fieldErrors);
    }

    const [district, category] = await Promise.all([
      prisma.district.findUnique({ where: { id: parsed.data.districtId } }),
      prisma.departmentCategory.findUnique({ where: { id: parsed.data.categoryId } }),
    ]);

    if (!district || !district.isActive) return fail(res, 400, 'INVALID_DISTRICT', 'Selected district is unavailable.');
    if (!category || !category.isActive) return fail(res, 400, 'INVALID_CATEGORY', 'Selected category is invalid.');

    // Prevent duplicate complaint submissions & duplicate confirmation emails from double-clicks/retries
    const sanitizedTitle = sanitizeText(parsed.data.title);
    const recentDuplicate = await prisma.complaint.findFirst({
      where: {
        citizenId: req.user!.id,
        districtId: district.id,
        categoryId: category.id,
        title: sanitizedTitle,
        createdAt: { gte: new Date(Date.now() - 30_000) },
      },
      include: { district: true, department: true, category: true },
    });
    if (recentDuplicate) {
      const existingEmailLog = await prisma.emailDeliveryLog.findUnique({
        where: { idempotencyKey: `cmp-confirm:${recentDuplicate.id}` },
      });
      return ok(
        res,
        {
          ...recentDuplicate,
          duplicatePrevented: true,
          emailDelivery: {
            status: existingEmailLog?.status ?? 'SKIPPED_UNCONFIGURED',
            logId: existingEmailLog?.id ?? null,
            sent: false,
            noticeMode: 'PENDING_RESEND_DOMAIN',
            notice: CONFIRMATION_EMAIL_NOTICE_EN,
          },
        },
        `Complaint already recorded with ID ${recentDuplicate.complaintNumber}. Duplicate submission prevented.`
      );
    }

    const routing = await resolveComplaintRouting({
      districtId: district.id,
      categoryId: category.id,
      areaType: parsed.data.areaType,
      tehsilId: parsed.data.tehsilId,
      blockId: parsed.data.blockId,
      wardId: parsed.data.wardId,
      gramPanchayatId: parsed.data.gramPanchayatId,
    });

    const priorityInput = typeof req.body?.priority === 'string' && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(req.body.priority)
      ? (req.body.priority as PriorityLevel)
      : PriorityLevel.MEDIUM;

    const complaint = await prisma.$transaction(async (tx) => {
      const complaintNumber = await generateDistrictComplaintNumber(tx, district.id, district.code);

      const trackingAccessToken = generateSecureToken(24);
      const createdComplaint = await tx.complaint.create({
        data: {
          complaintNumber,
          trackingAccessToken,
          citizenId: req.user!.id,
          districtId: district.id,
          departmentId: routing.departmentId,
          categoryId: category.id,
          areaType: parsed.data.areaType,
          tehsilId: parsed.data.tehsilId || null,
          blockId: parsed.data.blockId || null,
          wardId: parsed.data.wardId || null,
          gramPanchayatId: parsed.data.gramPanchayatId || null,
          locality: sanitizeText(parsed.data.locality),
          title: sanitizeText(parsed.data.title),
          description: sanitizeText(parsed.data.description),
          manualAddress: sanitizeText(parsed.data.manualAddress),
          latitude: parsed.data.gpsConsentGranted ? parsed.data.latitude ?? null : null,
          longitude: parsed.data.gpsConsentGranted ? parsed.data.longitude ?? null : null,
          gpsConsentGranted: parsed.data.gpsConsentGranted,
          preferredLanguage: parsed.data.preferredLanguage,
          status: ComplaintStatus.SUBMITTED,
          priority: priorityInput,
          needsRoutingReview: routing.needsRoutingReview,
          routingReason: routing.reason,
          slaPolicyId: routing.slaPolicyId,
          firstResponseDueAt: routing.firstResponseDueAt,
          slaDueAt: routing.slaDueAt,
        },
        include: {
          district: true,
          department: true,
          category: true,
        },
      });

      await tx.complaintStatusHistory.create({
        data: {
          complaintId: createdComplaint.id,
          previousStatus: null,
          newStatus: ComplaintStatus.SUBMITTED,
          actorId: req.user!.id,
          departmentId: routing.departmentId,
          remarks: routing.reason,
        },
      });

      return createdComplaint;
    });

    // Notify Citizen in-app + Email
    await createNotification({
      userId: req.user!.id,
      type: 'COMPLAINT_SUBMITTED',
      titleEn: `Complaint ${complaint.complaintNumber} Registered`,
      titleHi: `शिकायत ${complaint.complaintNumber} दर्ज हो गई है`,
      bodyEn: `Routed to ${complaint.department?.nameEn || 'District Review Queue'}.`,
      bodyHi: `आपकी शिकायत ${complaint.department?.nameHi || 'समीक्षा कतार'} को भेजी गई है।`,
      linkUrl: `/citizen/complaints/${complaint.id}`,
      metadata: { complaintId: complaint.id, complaintNumber: complaint.complaintNumber },
    });

    const lang = (parsed.data.preferredLanguage as 'en' | 'hi') || 'en';
    const trackAccessParam = complaint.trackingAccessToken ? `&access=${encodeURIComponent(complaint.trackingAccessToken)}` : '';
    const secureTrackUrl = `${env.FRONTEND_URL}/track?id=${complaint.complaintNumber}${trackAccessParam}`;
    const citizenEmail = buildBilingualEmail({
      templateKey: 'COMPLAINT_CONFIRMATION',
      language: lang,
      data: {
        citizenName: req.user!.fullName,
        complaintNumber: complaint.complaintNumber,
        districtName: lang === 'hi' ? district.nameHi : district.nameEn,
        departmentName: complaint.department ? (lang === 'hi' ? complaint.department.nameHi : complaint.department.nameEn) : 'Review Queue',
        categoryName: lang === 'hi' ? category.nameHi : category.nameEn,
        submittedAt: complaint.createdAt.toISOString(),
        title: complaint.title,
        trackingUrl: secureTrackUrl,
        supportUrl: `${env.FRONTEND_URL}/contact`,
      },
    });
    const citizenEmailResult = await dispatchEmail({
      recipientEmail: req.user!.email,
      recipientType: 'CITIZEN',
      language: lang,
      templateKey: 'COMPLAINT_CONFIRMATION',
      ...citizenEmail,
      idempotencyKey: `cmp-confirm:${complaint.id}`,
    });

    // Notify Department Dashboard Users + Verified Department Email
    if (complaint.department) {
      await notifyDepartmentUsers({
        districtId: district.id,
        departmentId: complaint.department.id,
        type: 'NEW_COMPLAINT_ROUTED',
        titleEn: `New Complaint ${complaint.complaintNumber}`,
        titleHi: `नई शिकायत ${complaint.complaintNumber}`,
        bodyEn: `${complaint.title} — ${complaint.locality}`,
        bodyHi: `${complaint.title} — ${complaint.locality}`,
        linkUrl: `/authority/complaints/${complaint.id}`,
        metadata: { complaintId: complaint.id, complaintNumber: complaint.complaintNumber },
      });

      if (complaint.department.officialEmail && complaint.department.verificationStatus === 'VERIFIED') {
        const deptEmail = buildBilingualEmail({
          templateKey: 'DEPARTMENT_ALERT',
          language: 'en',
          data: {
            complaintNumber: complaint.complaintNumber,
            districtName: district.nameEn,
            departmentName: complaint.department.nameEn,
            categoryName: category.nameEn,
            locality: complaint.locality,
            title: complaint.title,
            trackingUrl: `${env.FRONTEND_URL}/authority/complaints/${complaint.id}`,
          },
        });
        await dispatchEmail({
          recipientEmail: complaint.department.officialEmail,
          recipientType: 'DEPARTMENT',
          language: 'en',
          templateKey: 'DEPARTMENT_ALERT',
          ...deptEmail,
          idempotencyKey: `dept-alert:${complaint.id}:${complaint.department.id}`,
        });
      }
    }

    emitComplaintEvent({
      complaintId: complaint.id,
      citizenId: req.user!.id,
      districtId: district.id,
      departmentId: complaint.departmentId,
      event: 'complaint:created',
      payload: { id: complaint.id, complaintNumber: complaint.complaintNumber, status: complaint.status },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'COMPLAINT_CREATED',
      entityType: 'Complaint',
      entityId: complaint.id,
      districtId: district.id,
      metadata: { complaintNumber: complaint.complaintNumber, departmentId: complaint.departmentId },
      ipAddress: req.ip,
    });

    return created(
      res,
      {
        ...complaint,
        emailDelivery: {
          status: citizenEmailResult.status,
          logId: citizenEmailResult.id,
          sent: false,
          noticeMode: 'PENDING_RESEND_DOMAIN',
          notice: citizenEmailResult.notice,
          errorHint: null,
        },
      },
      `Complaint registered with ID ${complaint.complaintNumber}. ${citizenEmailResult.notice}`
    );
  } catch (err) {
    next(err);
  }
});

complaintsRouter.post('/:id/resend-confirmation', requireAuth, requireRole(UserRoleType.SUPER_ADMIN, UserRoleType.DISTRICT_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        citizen: { include: { profile: true } },
        district: true,
        department: true,
        category: true,
      },
    });
    if (!complaint) return fail(res, 404, 'COMPLAINT_NOT_FOUND', 'Complaint not found.');
    if (req.user!.primaryRole === UserRoleType.DISTRICT_ADMIN && complaint.districtId !== req.user!.districtId) {
      return fail(res, 403, 'FORBIDDEN_DISTRICT', 'District isolation enforced.');
    }

    const token = complaint.trackingAccessToken || generateSecureToken(24);
    if (!complaint.trackingAccessToken) {
      await prisma.complaint.update({ where: { id: complaint.id }, data: { trackingAccessToken: token } });
    }

    const lang = (complaint.preferredLanguage as 'en' | 'hi') || 'en';
    const secureTrackUrl = `${env.FRONTEND_URL}/track?id=${complaint.complaintNumber}&access=${encodeURIComponent(token)}`;
    const emailContent = buildBilingualEmail({
      templateKey: 'COMPLAINT_CONFIRMATION',
      language: lang,
      data: {
        citizenName: complaint.citizen.profile?.fullName || complaint.citizen.email,
        complaintNumber: complaint.complaintNumber,
        districtName: lang === 'hi' ? complaint.district.nameHi : complaint.district.nameEn,
        departmentName: complaint.department ? (lang === 'hi' ? complaint.department.nameHi : complaint.department.nameEn) : 'Review Queue',
        categoryName: lang === 'hi' ? complaint.category.nameHi : complaint.category.nameEn,
        submittedAt: complaint.createdAt.toISOString(),
        title: complaint.title,
        trackingUrl: secureTrackUrl,
        supportUrl: `${env.FRONTEND_URL}/contact`,
      },
    });

    const emailResult = await dispatchEmail({
      recipientEmail: complaint.citizen.email,
      recipientType: 'CITIZEN',
      language: lang,
      templateKey: 'COMPLAINT_CONFIRMATION',
      ...emailContent,
      idempotencyKey: `cmp-confirm-manual:${complaint.id}:${Date.now()}`,
      metadata: { resentByAdminId: req.user!.id },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'COMPLAINT_EMAIL_RESENT',
      entityType: 'Complaint',
      entityId: complaint.id,
      districtId: complaint.districtId,
      metadata: { logId: emailResult.id, status: emailResult.status },
      ipAddress: req.ip,
    });

    return ok(
      res,
      {
        logId: emailResult.id,
        status: emailResult.status,
        sent: false,
        noticeMode: 'PENDING_RESEND_DOMAIN',
        notice: emailResult.notice,
        error: null,
      },
      emailResult.notice
    );
  } catch (err) {
    next(err);
  }
});

complaintsRouter.patch('/:id/status', requireAuth, requireRole(UserRoleType.AUTHORITY, UserRoleType.DISTRICT_ADMIN, UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const schema = z.object({
      status: z.nativeEnum(ComplaintStatus),
      remarks: z.string().trim().min(2).max(1500),
      attachmentId: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Status and remarks are required.', parsed.error.flatten().fieldErrors);
    }

    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: { citizen: true, department: true, district: true },
    });
    if (!complaint) return fail(res, 404, 'COMPLAINT_NOT_FOUND', 'Complaint not found.');
    if (!canAccessComplaint(req.user, complaint)) {
      return fail(res, 403, 'FORBIDDEN_COMPLAINT_ACCESS', 'Cannot update complaint outside your jurisdiction.');
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.complaint.update({
        where: { id },
        data: {
          status: parsed.data.status,
          ...(!complaint.firstRespondedAt ? { firstRespondedAt: now } : {}),
          ...(parsed.data.status === ComplaintStatus.RESOLVED ? { resolvedAt: now } : {}),
          ...(parsed.data.status === ComplaintStatus.CLOSED ? { closedAt: now } : {}),
        },
        include: { department: true, district: true },
      });

      await tx.complaintStatusHistory.create({
        data: {
          complaintId: id,
          previousStatus: complaint.status,
          newStatus: parsed.data.status,
          actorId: req.user!.id,
          departmentId: complaint.departmentId,
          remarks: sanitizeText(parsed.data.remarks),
          attachmentId: parsed.data.attachmentId ?? null,
        },
      });

      return next;
    });

    const citLang = (complaint.citizen.preferredLanguage as 'en' | 'hi') || 'en';
    await createNotification({
      userId: complaint.citizenId,
      type: `COMPLAINT_${parsed.data.status}`,
      titleEn: `Complaint ${complaint.complaintNumber} — ${parsed.data.status}`,
      titleHi: `शिकायत ${complaint.complaintNumber} — स्थिति अपडेट (${parsed.data.status})`,
      bodyEn: parsed.data.remarks,
      bodyHi: parsed.data.remarks,
      linkUrl: `/citizen/complaints/${complaint.id}`,
      metadata: { complaintId: complaint.id, status: parsed.data.status },
    });

    const statusEmail = buildBilingualEmail({
      templateKey: 'STATUS_UPDATE',
      language: citLang,
      data: {
        complaintNumber: complaint.complaintNumber,
        newStatus: parsed.data.status,
        remarks: parsed.data.remarks,
        trackingUrl: `${env.FRONTEND_URL}/citizen/complaints/${complaint.id}`,
      },
    });
    await dispatchEmail({
      recipientEmail: complaint.citizen.email,
      recipientType: 'CITIZEN',
      language: citLang,
      templateKey: 'STATUS_UPDATE',
      ...statusEmail,
      idempotencyKey: `status:${complaint.id}:${parsed.data.status}:${now.getTime()}`,
    });

    emitComplaintEvent({
      complaintId: complaint.id,
      citizenId: complaint.citizenId,
      districtId: complaint.districtId,
      departmentId: complaint.departmentId,
      event: 'complaint:updated',
      payload: { id: complaint.id, status: parsed.data.status, remarks: parsed.data.remarks },
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'COMPLAINT_STATUS_UPDATED',
      entityType: 'Complaint',
      entityId: complaint.id,
      districtId: complaint.districtId,
      metadata: { from: complaint.status, to: parsed.data.status, remarks: parsed.data.remarks },
      ipAddress: req.ip,
    });

    return ok(res, updated, 'Complaint status updated.');
  } catch (err) {
    next(err);
  }
});

complaintsRouter.post('/:id/assign', requireAuth, requireRole(UserRoleType.AUTHORITY, UserRoleType.DISTRICT_ADMIN, UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const assignedToId = String(req.body?.assignedToId || req.user!.id);
    const notes = typeof req.body?.notes === 'string' ? req.body.notes : 'Accepted and assigned for action';

    const complaint = await prisma.complaint.findUnique({ where: { id } });
    if (!complaint) return fail(res, 404, 'COMPLAINT_NOT_FOUND', 'Complaint not found.');
    if (!canAccessComplaint(req.user, complaint)) {
      return fail(res, 403, 'FORBIDDEN', 'Outside your district/department scope.');
    }

    const assignee = await prisma.user.findUnique({ where: { id: assignedToId } });
    if (!assignee || assignee.status !== 'ACTIVE') {
      return fail(res, 400, 'INVALID_ASSIGNEE', 'Target officer account is not active.');
    }
    if (
      req.user!.primaryRole === UserRoleType.AUTHORITY &&
      (assignee.districtId !== complaint.districtId || assignee.departmentId !== complaint.departmentId)
    ) {
      return fail(res, 403, 'FORBIDDEN_ASSIGNEE', 'Cannot assign outside your department.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.complaintAssignment.updateMany({
        where: { complaintId: id, isActive: true },
        data: { isActive: false, unassignedAt: new Date() },
      });

      await tx.complaintAssignment.create({
        data: { complaintId: id, assignedToId, assignedById: req.user!.id, isActive: true, notes },
      });

      const nextStatus =
        complaint.status === ComplaintStatus.SUBMITTED || complaint.status === ComplaintStatus.RECEIVED
          ? ComplaintStatus.ASSIGNED
          : complaint.status;

      await tx.complaint.update({
        where: { id },
        data: { status: nextStatus, ...(!complaint.firstRespondedAt ? { firstRespondedAt: new Date() } : {}) },
      });

      await tx.complaintStatusHistory.create({
        data: {
          complaintId: id,
          previousStatus: complaint.status,
          newStatus: nextStatus,
          actorId: req.user!.id,
          departmentId: complaint.departmentId,
          remarks: notes,
        },
      });
    });

    await createNotification({
      userId: complaint.citizenId,
      type: 'COMPLAINT_ASSIGNED',
      titleEn: `Complaint ${complaint.complaintNumber} Assigned`,
      titleHi: `शिकायत ${complaint.complaintNumber} अधिकारी को आवंटित`,
      bodyEn: notes,
      bodyHi: notes,
      linkUrl: `/citizen/complaints/${complaint.id}`,
    });

    return ok(res, { assigned: true, assignedToId });
  } catch (err) {
    next(err);
  }
});

complaintsRouter.post('/:id/transfer', requireAuth, requireRole(UserRoleType.AUTHORITY, UserRoleType.DISTRICT_ADMIN, UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const schema = z.object({
      targetDepartmentId: z.string().min(1),
      reason: z.string().trim().min(5).max(500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Target department and transfer reason are required.');
    }

    const complaint = await prisma.complaint.findUnique({ where: { id } });
    if (!complaint) return fail(res, 404, 'COMPLAINT_NOT_FOUND', 'Complaint not found.');
    if (!canAccessComplaint(req.user, complaint)) return fail(res, 403, 'FORBIDDEN', 'Outside your jurisdiction.');

    const targetDept = await prisma.department.findUnique({ where: { id: parsed.data.targetDepartmentId } });
    if (!targetDept || targetDept.districtId !== complaint.districtId) {
      return fail(res, 400, 'INVALID_DEPARTMENT', 'Target department must belong to the same district.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.complaintAssignment.updateMany({
        where: { complaintId: id, isActive: true },
        data: { isActive: false, unassignedAt: new Date() },
      });

      const next = await tx.complaint.update({
        where: { id },
        data: {
          departmentId: targetDept.id,
          needsRoutingReview: false,
          status: ComplaintStatus.TRANSFERRED,
          routingReason: `Transferred: ${parsed.data.reason}`,
        },
        include: { department: true },
      });

      await tx.complaintStatusHistory.create({
        data: {
          complaintId: id,
          previousStatus: complaint.status,
          newStatus: ComplaintStatus.TRANSFERRED,
          actorId: req.user!.id,
          departmentId: targetDept.id,
          remarks: `Transferred to ${targetDept.nameEn}: ${parsed.data.reason}`,
        },
      });
      return next;
    });

    await notifyDepartmentUsers({
      districtId: complaint.districtId,
      departmentId: targetDept.id,
      type: 'COMPLAINT_TRANSFERRED_IN',
      titleEn: `Transferred Complaint ${complaint.complaintNumber}`,
      titleHi: `स्थानांतरित शिकायत ${complaint.complaintNumber}`,
      bodyEn: parsed.data.reason,
      bodyHi: parsed.data.reason,
      linkUrl: `/authority/complaints/${complaint.id}`,
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'COMPLAINT_REASSIGNED',
      entityType: 'Complaint',
      entityId: id,
      districtId: complaint.districtId,
      metadata: { fromDepartmentId: complaint.departmentId, toDepartmentId: targetDept.id, reason: parsed.data.reason },
      ipAddress: req.ip,
    });

    return ok(res, updated, `Transferred to ${targetDept.nameEn}`);
  } catch (err) {
    next(err);
  }
});

complaintsRouter.post('/:id/escalate', requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const reason = String(req.body?.reason || 'Escalated for higher administrative review').trim();
    const complaint = await prisma.complaint.findUnique({ where: { id } });
    if (!complaint) return fail(res, 404, 'NOT_FOUND', 'Complaint not found.');
    if (!canAccessComplaint(req.user, complaint)) return fail(res, 403, 'FORBIDDEN', 'Not authorised.');

    const dmDept = await prisma.department.findFirst({
      where: { districtId: complaint.districtId, code: 'DISTRICT_ADMIN' },
    });

    await prisma.$transaction(async (tx) => {
      await tx.complaint.update({
        where: { id },
        data: {
          isEscalated: true,
          escalationLevel: complaint.escalationLevel + 1,
          status: ComplaintStatus.ESCALATED,
          departmentId: dmDept?.id ?? complaint.departmentId,
        },
      });
      await tx.escalationHistory.create({
        data: {
          complaintId: id,
          fromDepartmentId: complaint.departmentId,
          toDepartmentId: dmDept?.id ?? complaint.departmentId,
          triggeredById: req.user!.id,
          escalationLevel: complaint.escalationLevel + 1,
          reason,
          isAutomatic: false,
        },
      });
      await tx.complaintStatusHistory.create({
        data: {
          complaintId: id,
          previousStatus: complaint.status,
          newStatus: ComplaintStatus.ESCALATED,
          actorId: req.user!.id,
          departmentId: dmDept?.id ?? complaint.departmentId,
          remarks: `Escalated: ${reason}`,
        },
      });
    });

    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'COMPLAINT_ESCALATED',
      entityType: 'Complaint',
      entityId: id,
      districtId: complaint.districtId,
      metadata: { reason },
      ipAddress: req.ip,
    });

    return ok(res, { escalated: true });
  } catch (err) {
    next(err);
  }
});

complaintsRouter.post('/:id/archive', requireAuth, requireRole(UserRoleType.SUPER_ADMIN), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await prisma.complaint.update({
      where: { id },
      data: { isArchived: true, archivedAt: new Date() },
    });
    await recordAuditLog({
      actorUserId: req.user!.id,
      action: 'COMPLAINT_ARCHIVED',
      entityType: 'Complaint',
      entityId: id,
      ipAddress: req.ip,
    });
    return ok(res, { archived: true });
  } catch (err) {
    next(err);
  }
});

assignmentsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const items = await prisma.complaintAssignment.findMany({
      where: req.user!.primaryRole === UserRoleType.AUTHORITY ? { assignedToId: req.user!.id } : {},
      include: {
        complaint: { select: { id: true, complaintNumber: true, title: true, status: true } },
        assignedTo: { select: { id: true, email: true, profile: { select: { fullName: true } } } },
      },
      orderBy: { assignedAt: 'desc' },
      take: 50,
    });
    return ok(res, items);
  } catch (err) {
    next(err);
  }
});

statusHistoryRouter.get('/:complaintId', requireAuth, async (req, res, next) => {
  try {
    const complaintId = String(req.params.complaintId);
    const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
    if (!complaint) return fail(res, 404, 'NOT_FOUND', 'Complaint not found.');
    if (!canAccessComplaint(req.user, complaint)) return fail(res, 403, 'FORBIDDEN', 'Unauthorized.');

    const history = await prisma.complaintStatusHistory.findMany({
      where: { complaintId },
      include: {
        actor: { select: { id: true, primaryRole: true, profile: { select: { fullName: true } } } },
        department: { select: { id: true, nameEn: true, nameHi: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return ok(res, history);
  } catch (err) {
    next(err);
  }
});
