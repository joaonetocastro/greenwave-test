import { User, UserRole } from '../../domain/user';
import { ConflictError } from '../../shared/errors';
import { PasswordHasher } from '../ports/password-hasher';
import { IUserRepository } from '../ports/user-repository';

interface CreateUserDTO {
  username: string;
  password: string;
  role?: UserRole;
}

export class CreateUserUSecase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(input: CreateUserDTO): Promise<User> {
    const userExists = await this.userRepository.findUserByUsername(input.username);
    if (userExists) throw new ConflictError('Usuário já existe');

    const passwordHash = await this.passwordHasher.hash(input.password);
    return this.userRepository.createUser({ username: input.username, passwordHash, role: input.role ?? UserRole.COMMON_USER });
  }
}
