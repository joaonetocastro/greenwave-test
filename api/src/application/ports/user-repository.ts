import { User, UserRole } from '../../domain/user';

export interface IUserRepository {
  createUser(input: { username: string; passwordHash: string; role: UserRole }): Promise<User>;
  findUserByUsername(username: string): Promise<User | null>;
}
