import { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { sha256 } from '../utils/crypto';
import { setSocketServer } from '../services/notification.service';

function parseCookieHeader(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) out[key] = val;
  }
  return out;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: [env.FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie || '';
      const parsed = parseCookieHeader(rawCookie);
      const sessionToken = parsed.ns_session || (socket.handshake.auth?.sessionToken as string | undefined);
      if (!sessionToken) {
        return next(new Error('AUTHENTICATION_REQUIRED'));
      }

      const tokenHash = sha256(sessionToken);
      const session = await prisma.session.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (!session || session.revokedAt || session.expiresAt <= new Date() || session.user.status !== 'ACTIVE') {
        return next(new Error('SESSION_INVALID'));
      }

      socket.data.user = {
        id: session.user.id,
        primaryRole: session.user.primaryRole,
        districtId: session.user.districtId,
        departmentId: session.user.departmentId,
      };
      next();
    } catch {
      next(new Error('SOCKET_AUTH_FAILED'));
    }
  });

  io.on('connection', (socket) => {
    const u = socket.data.user as {
      id: string;
      primaryRole: string;
      districtId: string | null;
      departmentId: string | null;
    };

    // Strict room isolation by user role, district, and department
    socket.join(`user:${u.id}`);

    if (u.primaryRole === 'AUTHORITY' && u.districtId && u.departmentId) {
      socket.join(`dept:${u.districtId}:${u.departmentId}`);
    } else if (u.primaryRole === 'DISTRICT_ADMIN' && u.districtId) {
      socket.join(`district_admin:${u.districtId}`);
    } else if (u.primaryRole === 'SUPER_ADMIN') {
      socket.join('super_admin');
    }

    socket.on('subscribe:complaint', async (complaintId: string) => {
      if (typeof complaintId !== 'string' || !complaintId) return;
      const complaint = await prisma.complaint.findUnique({
        where: { id: complaintId },
        select: { id: true, citizenId: true, districtId: true, departmentId: true },
      });
      if (!complaint) return;

      const allowed =
        u.primaryRole === 'SUPER_ADMIN' ||
        (u.primaryRole === 'DISTRICT_ADMIN' && complaint.districtId === u.districtId) ||
        (u.primaryRole === 'AUTHORITY' &&
          complaint.districtId === u.districtId &&
          complaint.departmentId === u.departmentId) ||
        complaint.citizenId === u.id;

      if (allowed) {
        socket.join(`complaint:${complaint.id}`);
      }
    });
  });

  setSocketServer(io);
  return io;
}
