import { PrismaClient } from '@prisma/client';
import { buildApp } from './http/app';

export function createContainer() {
  const prisma = new PrismaClient();
  const app = buildApp(() => prisma.$queryRaw`SELECT 1`);

  app.addHook('onClose', async () => { await prisma.$disconnect(); });

  return { app };
}
