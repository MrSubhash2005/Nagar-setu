import http from 'node:http';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { createApp } from './app';
import { initSocketServer } from './sockets';
import { startBackgroundWorkers, stopBackgroundWorkers } from './jobs/slaWorker';

async function bootstrapServer() {
  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  await prisma.$connect();
  startBackgroundWorkers();

  httpServer.listen(env.PORT, () => {
    console.log(`[nagar-setu-api] Running on http://127.0.0.1:${env.PORT}`);
    console.log(`[nagar-setu-api] OpenAPI Docs: http://127.0.0.1:${env.PORT}/api/docs`);
  });

  const shutdown = async () => {
    console.log('[nagar-setu-api] Shutting down...');
    await stopBackgroundWorkers();
    await prisma.$disconnect();
    httpServer.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrapServer().catch((err) => {
  console.error('[nagar-setu-api] Failed to start:', err);
  process.exit(1);
});
