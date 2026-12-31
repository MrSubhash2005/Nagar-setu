import { Prisma } from '@prisma/client';
import { Server as SocketIOServer } from 'socket.io';
import { prisma } from '../config/prisma';

let ioInstance: SocketIOServer | null = null;

export function setSocketServer(io: SocketIOServer) {
  ioInstance = io;
}

export function getSocketServer(): SocketIOServer | null {
  return ioInstance;
}

export async function createNotification(params: {
  userId: string;
  type: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  linkUrl?: string;
  metadata?: Record<string, unknown>;
}) {
  const notif = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      titleEn: params.titleEn,
      titleHi: params.titleHi,
      bodyEn: params.bodyEn,
      bodyHi: params.bodyHi,
      linkUrl: params.linkUrl ?? null,
      metadata: (params.metadata ?? {}) as Prisma.InputJsonValue,
    },
  });

  if (ioInstance) {
    ioInstance.to(`user:${params.userId}`).emit('notification:new', notif);
  }
  return notif;
}

export async function notifyDepartmentUsers(params: {
  districtId: string;
  departmentId: string;
  type: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  linkUrl?: string;
  metadata?: Record<string, unknown>;
}) {
  const officers = await prisma.user.findMany({
    where: {
      districtId: params.districtId,
      departmentId: params.departmentId,
      primaryRole: 'AUTHORITY',
      status: 'ACTIVE',
    },
    select: { id: true },
  });

  const results = [];
  for (const officer of officers) {
    results.push(
      await createNotification({
        userId: officer.id,
        type: params.type,
        titleEn: params.titleEn,
        titleHi: params.titleHi,
        bodyEn: params.bodyEn,
        bodyHi: params.bodyHi,
        linkUrl: params.linkUrl,
        metadata: params.metadata,
      })
    );
  }

  if (ioInstance) {
    ioInstance.to(`dept:${params.districtId}:${params.departmentId}`).emit('complaint:dept-update', {
      type: params.type,
      ...params.metadata,
    });
  }

  return results;
}

export function emitComplaintEvent(params: {
  complaintId: string;
  citizenId: string;
  districtId: string;
  departmentId?: string | null;
  event: string;
  payload: Record<string, unknown>;
}) {
  if (!ioInstance) return;
  ioInstance.to(`user:${params.citizenId}`).emit(params.event, params.payload);
  if (params.departmentId) {
    ioInstance.to(`dept:${params.districtId}:${params.departmentId}`).emit(params.event, params.payload);
  }
  ioInstance.to(`district_admin:${params.districtId}`).emit(params.event, params.payload);
  ioInstance.to('super_admin').emit(params.event, params.payload);
}
