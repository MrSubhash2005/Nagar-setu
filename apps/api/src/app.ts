import express, { NextFunction, Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { env } from './config/env';
import { mountSwagger } from './config/swagger';
import { attachSession, csrfOriginGuard } from './middleware/auth';
import { AppError, fail } from './utils/response';
import { healthRouter } from './routes/health.routes';
import { authRouter } from './routes/auth.routes';
import { usersRouter } from './routes/users.routes';
import { districtsRouter, divisionsRouter, locationsRouter } from './routes/districts.routes';
import { departmentsRouter } from './routes/departments.routes';
import { officersRouter } from './routes/officers.routes';
import { invitationsRouter } from './routes/invitations.routes';
import { authorityVerificationRouter } from './routes/authorityVerification.routes';
import { assignmentsRouter, complaintsRouter, statusHistoryRouter } from './routes/complaints.routes';
import { attachmentsRouter } from './routes/attachments.routes';
import { notificationsRouter } from './routes/notifications.routes';
import { messagesRouter } from './routes/messages.routes';
import { feedbackRouter } from './routes/feedback.routes';
import { tourismRouter } from './routes/tourism.routes';
import { aiRouter } from './routes/ai.routes';
import { adminRouter, auditRouter, reportsRouter, settingsRouter } from './routes/admin.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = [
    env.FRONTEND_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
  ];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError(403, 'CORS_BLOCKED', 'Origin not permitted by CORS policy.'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(csrfOriginGuard);
  app.use(attachSession);

  mountSwagger(app);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/divisions', divisionsRouter);
  app.use('/api/districts', districtsRouter);
  app.use('/api/locations', locationsRouter);
  app.use('/api/departments', departmentsRouter);
  app.use('/api/officers', officersRouter);
  app.use('/api/invitations', invitationsRouter);
  app.use('/api/authority-requests', authorityVerificationRouter);
  app.use('/api/complaints', complaintsRouter);
  app.use('/api/assignments', assignmentsRouter);
  app.use('/api/status-history', statusHistoryRouter);
  app.use('/api/attachments', attachmentsRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/messages', messagesRouter);
  app.use('/api/feedback', feedbackRouter);
  app.use('/api/tourism', tourismRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/audit', auditRouter);

  app.use((_req, res) => {
    return fail(res, 404, 'ROUTE_NOT_FOUND', 'API endpoint not found.');
  });

  // Never leak stack traces to clients
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      return fail(res, err.statusCode, err.code, err.message, err.details);
    }
    if (err instanceof ZodError) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Input validation failed.', err.flatten().fieldErrors);
    }
    if (env.NODE_ENV !== 'production') {
      console.error('[api-error]', err);
    }
    return fail(res, 500, 'INTERNAL_SERVER_ERROR', 'An unexpected server error occurred.');
  });

  return app;
}
