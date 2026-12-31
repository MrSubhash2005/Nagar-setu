import { ComplaintStatus } from '@prisma/client';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { buildBilingualEmail, dispatchEmail } from '../services/email.service';
import { createNotification, emitComplaintEvent, notifyDepartmentUsers } from '../services/notification.service';
import { recordAuditLog } from '../services/audit.service';

let intervalHandle: NodeJS.Timeout | null = null;
let bullWorker: Worker | null = null;
let bullQueue: Queue | null = null;

export async function processSlaAndEmailCycle(): Promise<{ overdueMarked: number; escalated: number; emailsRetried: number }> {
  const now = new Date();
  let overdueMarked = 0;
  let escalated = 0;
  const emailsRetried = 0;

  // 2. Check open complaints past SLA due date
  const overdueComplaints = await prisma.complaint.findMany({
    where: {
      status: { notIn: [ComplaintStatus.RESOLVED, ComplaintStatus.CITIZEN_FEEDBACK, ComplaintStatus.CLOSED, ComplaintStatus.REJECTED] },
      slaDueAt: { lte: now },
      isArchived: false,
    },
    include: { district: true, department: true, citizen: true },
    take: 30,
  });

  for (const c of overdueComplaints) {
    if (!c.isOverdue) {
      await prisma.complaint.update({
        where: { id: c.id },
        data: { isOverdue: true },
      });
      overdueMarked++;
    }

    if (!c.isEscalated) {
      const adminDept = await prisma.department.findFirst({
        where: { districtId: c.districtId, code: 'DISTRICT_ADMIN' },
      });

      await prisma.$transaction(async (tx) => {
        await tx.complaint.update({
          where: { id: c.id },
          data: {
            isEscalated: true,
            escalationLevel: c.escalationLevel + 1,
            status: ComplaintStatus.ESCALATED,
          },
        });

        await tx.escalationHistory.create({
          data: {
            complaintId: c.id,
            fromDepartmentId: c.departmentId,
            toDepartmentId: adminDept?.id ?? c.departmentId,
            escalationLevel: c.escalationLevel + 1,
            reason: 'Automatic SLA target exceeded escalation',
            isAutomatic: true,
          },
        });

        await tx.complaintStatusHistory.create({
          data: {
            complaintId: c.id,
            previousStatus: c.status,
            newStatus: ComplaintStatus.ESCALATED,
            actorId: c.citizenId,
            departmentId: adminDept?.id ?? c.departmentId,
            remarks: 'Automatically flagged & escalated because platform SLA target passed.',
          },
        });
      });

      await createNotification({
        userId: c.citizenId,
        type: 'COMPLAINT_ESCALATED',
        titleEn: `Complaint ${c.complaintNumber} Escalated`,
        titleHi: `शिकायत ${c.complaintNumber} अग्रसारित की गई`,
        bodyEn: 'Your complaint exceeded its platform SLA target and was escalated for priority review.',
        bodyHi: 'निर्धारित समय सीमा पार होने के कारण आपकी शिकायत प्राथमिकता समीक्षा हेतु अग्रसारित की गई है।',
        linkUrl: `/citizen/complaints/${c.id}`,
        metadata: { complaintId: c.id, complaintNumber: c.complaintNumber },
      });

      if (adminDept) {
        await notifyDepartmentUsers({
          districtId: c.districtId,
          departmentId: adminDept.id,
          type: 'SLA_ESCALATION_ALERT',
          titleEn: `SLA Escalation: ${c.complaintNumber}`,
          titleHi: `SLA एस्केलेशन: ${c.complaintNumber}`,
          bodyEn: `Complaint ${c.complaintNumber} (${c.title}) crossed SLA target and requires administrative attention.`,
          bodyHi: `शिकायत ${c.complaintNumber} (${c.title}) निर्धारित समय सीमा से अधिक लंबित है।`,
          linkUrl: `/authority/complaints/${c.id}`,
          metadata: { complaintId: c.id },
        });

        if (adminDept.officialEmail) {
          const email = buildBilingualEmail({
            templateKey: 'ESCALATION_ALERT',
            language: 'en',
            data: {
              complaintNumber: c.complaintNumber,
              reason: 'Platform SLA target exceeded',
              trackingUrl: `${env.FRONTEND_URL}/authority/complaints/${c.id}`,
            },
          });
          await dispatchEmail({
            recipientEmail: adminDept.officialEmail,
            recipientType: 'DEPARTMENT',
            language: 'en',
            templateKey: 'ESCALATION_ALERT',
            ...email,
            idempotencyKey: `auto-esc:${c.id}:${c.escalationLevel + 1}`,
          });
        }
      }

      await recordAuditLog({
        action: 'COMPLAINT_AUTO_ESCALATED',
        entityType: 'Complaint',
        entityId: c.id,
        districtId: c.districtId,
        metadata: { complaintNumber: c.complaintNumber },
      });

      emitComplaintEvent({
        complaintId: c.id,
        citizenId: c.citizenId,
        districtId: c.districtId,
        departmentId: c.departmentId,
        event: 'complaint:updated',
        payload: { id: c.id, status: 'ESCALATED', isOverdue: true, isEscalated: true },
      });

      escalated++;
    }
  }

  return { overdueMarked, escalated, emailsRetried };
}

export function startBackgroundWorkers() {
  if (env.NODE_ENV === 'test') return;

  if (env.REDIS_URL) {
    try {
      const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
      bullQueue = new Queue('nagar-setu-sla', { connection });
      bullWorker = new Worker(
        'nagar-setu-sla',
        async () => {
          await processSlaAndEmailCycle();
        },
        { connection }
      );
      bullQueue.add('sla-tick', {}, { repeat: { every: 60_000 } }).catch(() => {});
      console.log('[worker] Started BullMQ Redis SLA & Email worker.');
      return;
    } catch (err) {
      console.warn('[worker] Redis unavailable, falling back to DB interval worker:', err);
    }
  }

  intervalHandle = setInterval(() => {
    processSlaAndEmailCycle().catch((err) => {
      console.error('[worker] Cycle failed:', err);
    });
  }, 60_000);
  console.log('[worker] Started DB-backed SLA & Email retry worker (60s interval).');
}

export async function stopBackgroundWorkers() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
  if (bullWorker) await bullWorker.close();
  if (bullQueue) await bullQueue.close();
}
