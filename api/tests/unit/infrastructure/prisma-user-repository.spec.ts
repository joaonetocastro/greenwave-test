import { Prisma, PrismaClient } from '@prisma/client';
import { UserRole } from '../../../src/domain/user';
import { PrismaUserRepository } from '../../../src/infrastructure/repositories/prisma-user-repository';
import { ConflictError } from '../../../src/shared/errors';

describe('repositório Prisma', () => {
  it('traduz violação de unicidade do username em conflito', async () => {
    const error = new Prisma.PrismaClientKnownRequestError('unique', {
      code: 'P2002', clientVersion: '6.19.3', meta: { target: ['username'] },
    });
    const prisma = { user: { create: jest.fn().mockRejectedValue(error) } } as unknown as PrismaClient;
    const repository = new PrismaUserRepository(prisma);
    await expect(repository.createUser({ username: 'ana', passwordHash: 'hash', role: UserRole.COMMON_USER })).rejects.toBeInstanceOf(ConflictError);
  });
});
