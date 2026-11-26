import { Prisma, PrismaClient } from '@prisma/client';
import { IUserRepository } from '../../application/ports/user-repository';
import { User, UserRole } from '../../domain/user';
import { ConflictError } from '../../shared/errors';

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createUser(input: { username: string; passwordHash: string; role: UserRole }): Promise<User> {
    try {
      const user = await this.prisma.user.create({ data: input });
      return { id: user.id, username: user.username, role: user.role as UserRole };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' &&
          Array.isArray(error.meta?.target) && error.meta.target.includes('username')) {
        throw new ConflictError('Usuário já existe');
      }
      throw error;
    }
  }

  async findCredentialsByUsername(username: string): Promise<(User & { passwordHash: string }) | null> {
    const user = await this.prisma.user.findUnique({ where: { username } });
    return user ? { id: user.id, username: user.username, role: user.role as UserRole, passwordHash: user.passwordHash } : null;
  }

  async findUserByUsername(username: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { username } });
    return user ? { id: user.id, username: user.username, role: user.role as UserRole } : null;
  }
}
