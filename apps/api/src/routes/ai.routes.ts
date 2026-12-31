import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth } from '../middleware/auth';
import {
  chatWithAi,
  checkComplaintDuplicates,
  classifyComplaintText,
  getAiHealth,
  summarizeText,
  translateAssist,
} from '../services/ai.service';
import { fail, ok } from '../utils/response';

export const aiRouter = Router();

aiRouter.get('/health', async (_req, res) => {
  const status = await getAiHealth();
  return ok(res, status);
});

aiRouter.post('/classify', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      text: z.string().min(3).max(5000),
      title: z.string().max(300).optional(),
      areaType: z.enum(['URBAN', 'RURAL']).optional(),
      language: z.enum(['en', 'hi']).default('en'),
      complaintId: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Text (min 3 chars) is required.');

    const result = await classifyComplaintText(parsed.data);
    return ok(res, result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/duplicates', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      districtId: z.string().min(1),
      title: z.string().min(3),
      description: z.string().min(5),
      locality: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'District, title, and description required.');

    const result = await checkComplaintDuplicates(parsed.data);
    return ok(res, result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/summarize', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().optional(),
      description: z.string().min(5).max(8000),
      language: z.enum(['en', 'hi']).default('en'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Description required.');

    const result = await summarizeText(parsed.data);
    return ok(res, result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/translate-assist', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      text: z.string().min(1).max(3000),
      targetLanguage: z.enum(['en', 'hi']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Text and targetLanguage required.');

    const result = await translateAssist(parsed.data);
    return ok(res, result);
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/chat', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      message: z.string().min(1).max(2000),
      language: z.enum(['en', 'hi', 'auto']).default('auto'),
      context: z.record(z.unknown()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Message is required.');

    const u = req.user!;
    let context: Record<string, unknown> = { ...(parsed.data.context || {}) };

    if (u.primaryRole === 'CITIZEN') {
      const [recentOwn, dist] = await Promise.all([
        prisma.complaint.findMany({
          where: { citizenId: u.id, isArchived: false },
          select: {
            complaintNumber: true,
            title: true,
            status: true,
            createdAt: true,
            department: { select: { nameEn: true, nameHi: true } },
            district: { select: { nameEn: true, nameHi: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
        u.districtId
          ? prisma.district.findUnique({ where: { id: u.districtId }, select: { nameEn: true, nameHi: true } })
          : Promise.resolve(null),
      ]);
      context = {
        ...context,
        districtName: dist ? (parsed.data.language === 'hi' ? dist.nameHi : dist.nameEn) : undefined,
        userComplaints: recentOwn.map((c) => ({
          complaintNumber: c.complaintNumber,
          title: c.title,
          status: c.status,
          departmentName: c.department ? (parsed.data.language === 'hi' ? c.department.nameHi : c.department.nameEn) : null,
          districtName: parsed.data.language === 'hi' ? c.district.nameHi : c.district.nameEn,
        })),
      };
    } else if (u.primaryRole === 'AUTHORITY' && u.districtId && u.departmentId) {
      const [pendingCount, overdueCount, recentQueue, dept] = await Promise.all([
        prisma.complaint.count({
          where: { districtId: u.districtId, departmentId: u.departmentId, status: { notIn: ['RESOLVED', 'CLOSED', 'REJECTED'] } },
        }),
        prisma.complaint.count({
          where: { districtId: u.districtId, departmentId: u.departmentId, isOverdue: true, status: { notIn: ['RESOLVED', 'CLOSED'] } },
        }),
        prisma.complaint.findMany({
          where: { districtId: u.districtId, departmentId: u.departmentId, status: { notIn: ['CLOSED', 'REJECTED'] } },
          select: { complaintNumber: true, title: true, status: true, isOverdue: true },
          orderBy: [{ isOverdue: 'desc' }, { createdAt: 'desc' }],
          take: 4,
        }),
        prisma.department.findUnique({ where: { id: u.departmentId }, select: { nameEn: true, nameHi: true } }),
      ]);
      context = {
        ...context,
        pendingCount,
        overdueCount,
        departmentName: dept?.nameEn,
        recentComplaints: recentQueue,
      };
    } else if (u.primaryRole === 'SUPER_ADMIN' || u.primaryRole === 'DISTRICT_ADMIN') {
      const districtFilter = u.primaryRole === 'DISTRICT_ADMIN' && u.districtId ? { districtId: u.districtId } : {};
      const [totalComplaints, resolvedComplaints, overdueComplaints, escalatedComplaints, unroutedComplaints, distList] = await Promise.all([
        prisma.complaint.count({ where: { ...districtFilter, isArchived: false } }),
        prisma.complaint.count({ where: { ...districtFilter, status: { in: ['RESOLVED', 'CITIZEN_FEEDBACK', 'CLOSED'] } } }),
        prisma.complaint.count({ where: { ...districtFilter, isOverdue: true, status: { notIn: ['RESOLVED', 'CLOSED'] } } }),
        prisma.complaint.count({ where: { ...districtFilter, isEscalated: true } }),
        prisma.complaint.count({ where: { ...districtFilter, needsRoutingReview: true } }),
        prisma.district.findMany({
          where: u.primaryRole === 'DISTRICT_ADMIN' && u.districtId ? { id: u.districtId } : { isActive: true },
          select: { id: true, code: true, nameEn: true },
        }),
      ]);
      const districtBreakdown = await Promise.all(
        distList.map(async (d) => {
          const [total, overdue, resolved] = await Promise.all([
            prisma.complaint.count({ where: { districtId: d.id, isArchived: false } }),
            prisma.complaint.count({ where: { districtId: d.id, isOverdue: true, status: { notIn: ['RESOLVED', 'CLOSED'] } } }),
            prisma.complaint.count({ where: { districtId: d.id, status: { in: ['RESOLVED', 'CITIZEN_FEEDBACK', 'CLOSED'] } } }),
          ]);
          return { code: d.code, nameEn: d.nameEn, total, overdue, resolved };
        })
      );
      context = { ...context, totalComplaints, resolvedComplaints, overdueComplaints, escalatedComplaints, unroutedComplaints, districtBreakdown };
    }

    const result = await chatWithAi({
      message: parsed.data.message,
      role: u.primaryRole,
      language: parsed.data.language,
      context,
    });

    await prisma.aiConversation.create({
      data: {
        userId: u.id,
        role: u.primaryRole,
        language: parsed.data.language,
        messages: [
          { role: 'user', text: parsed.data.message, timestamp: new Date().toISOString() },
          { role: 'assistant', text: result.reply, timestamp: new Date().toISOString() },
        ] as Prisma.InputJsonValue,
      },
    });

    return ok(res, result);
  } catch (err) {
    next(err);
  }
});
