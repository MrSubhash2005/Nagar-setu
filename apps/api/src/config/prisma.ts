import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var __nagarSetuPrisma: PrismaClient | undefined;
}

export const prisma =
  global.__nagarSetuPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.__nagarSetuPrisma = prisma;
}
