import { User, UserRole } from '../../domain/user';
import { ConflictError } from '../../shared/errors';
import { PasswordCrypt } from '../ports/password-crypt';
import { IUserRepository } from '../ports/user-repository';

interface CreateUserDTO {
  username: string;
  password: string;
  role?: UserRole;
}

export class CreateUserUsecase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordCrypt: PasswordCrypt,
  ) {}

  async execute(input: CreateUserDTO): Promise<User> {
    const userExists = await this.userRepository.findUserByUsername(input.username);
    if (userExists) throw new ConflictError('Usuário já existe');

    const passwordHash = await this.passwordCrypt.hash(input.password);
    return this.userRepository.createUser({ username: input.username, passwordHash, role: input.role ?? UserRole.COMMON_USER });
  }
}
