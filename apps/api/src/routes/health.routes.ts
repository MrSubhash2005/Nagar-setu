import { Router } from 'express';
import { prisma } from '../config/prisma';
import { getIntegrationStatus } from '../config/env';
import { getAiHealth } from '../services/ai.service';
import { ok } from '../utils/response';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  let dbConnected = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  const ai = await getAiHealth();
  const integrations = getIntegrationStatus();

  return ok(res, {
    status: dbConnected ? 'ok' : 'degraded',
    service: 'nagar-setu-api',
    timestamp: new Date().toISOString(),
    databaseConnected: dbConnected,
    ai,
    integrations,
  });
});
