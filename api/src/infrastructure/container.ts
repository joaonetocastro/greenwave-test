import { PrismaClient } from '@prisma/client';
import { buildApp } from './http/app';
import { CreateUserUSecase } from '../application/user/create-user';
import { BcryptPasswordHasher } from './cryptography/bcrypt-password-hasher';
import { PrismaUserRepository } from './repositories/prisma-user-repository';

export function createContainer() {
  const prisma = new PrismaClient();
  const createUser = new CreateUserUSecase(new PrismaUserRepository(prisma), new BcryptPasswordHasher());
  const app = buildApp({ checkDatabase: () => prisma.$queryRaw`SELECT 1`, createUser });

  app.addHook('onClose', async () => { await prisma.$disconnect(); });

  return { app, createUser };
}
