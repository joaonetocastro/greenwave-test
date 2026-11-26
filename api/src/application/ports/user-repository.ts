import { User, UserRole } from '../../domain/user';

export interface IUserRepository {
  createUser(input: { username: string; passwordHash: string; role: UserRole }): Promise<User>;
  findCredentialsByUsername(username: string): Promise<(User & { passwordHash: string }) | null>;
  findUserByUsername(username: string): Promise<User | null>;
}
