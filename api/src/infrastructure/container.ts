import { PrismaClient } from '@prisma/client';
import { buildApp } from './http/app';
import { LoginUserUseCase } from '../application/user/login-user';
import { JwtTokenService } from './cryptography/jwt-token-service';
import { CreateUserUsecase } from '../application/user/create-user';
import { BcryptPasswordCrypt } from './cryptography/bcrypt-password-crypt';
import { PrismaUserRepository } from './repositories/prisma-user-repository';

export function createContainer() {
  const prisma = new PrismaClient();
  const repository = new PrismaUserRepository(prisma);
  const passwordCrypt = new BcryptPasswordCrypt();
  const tokens = new JwtTokenService(process.env.JWT_SECRET ?? '');
  const createUser = new CreateUserUsecase(repository, passwordCrypt);
  const loginUser = new LoginUserUseCase(repository, passwordCrypt, tokens);
  const app = buildApp({ checkDatabase: () => prisma.$queryRaw`SELECT 1`, createUser, loginUser });

  app.addHook('onClose', async () => { await prisma.$disconnect(); });

  return { app, createUser, loginUser };
}
