import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { validateIsString, validateNotNull, validateNotUndefined, validateIsObject, validateStringLength } from '../../shared/validators';
import { User, UserRole } from '../../domain/user';
import { BadRequestError, ConflictError, ForbiddenError } from '../../shared/errors';
import { TokenPayload } from '../ports/token-service';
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

  async execute(input: CreateUserDTO, actor?: TokenPayload | null): Promise<User> {
    try {
      this.validateInput(input);
      if (input.role === UserRole.ADMIN && actor?.role !== UserRole.ADMIN) throw new ForbiddenError('Apenas administradores podem criar administradores');
      const userExists = await this.userRepository.findUserByUsername(input.username);
      if (userExists) throw new ConflictError('Usuário já existe');

      const passwordHash = await this.passwordCrypt.hash(input.password);
      return await this.userRepository.createUser({ username: input.username, passwordHash, role: input.role ?? UserRole.COMMON_USER });
    } catch (error) {
      if (!(error instanceof AppError)) logger.error('Falha inesperada no caso de uso', { operation: 'create.user', errorType: error instanceof Error ? error.name : 'UnknownError' });
      throw error;
    }
  }

  private validateInput(input: CreateUserDTO): void {
    validateNotUndefined(input, new BadRequestError('Dados obrigatórios'));
    validateNotNull(input, new BadRequestError('Dados obrigatórios'));
    validateIsObject(input, ['username', 'password'], ['username', 'password', 'role'], new BadRequestError('Dados de usuário inválidos'));
    validateIsString(input.username, new BadRequestError('Nome de usuário inválido'));
    validateStringLength(input.username, 1, 100, new BadRequestError('O nome de usuário deve ter entre 1 e 100 caracteres'));
    validateIsString(input.password, new BadRequestError('A senha é obrigatória'));
    validateStringLength(input.password, 1, Infinity, new BadRequestError('A senha é obrigatória'));
    if (input.role !== undefined && input.role !== UserRole.ADMIN && input.role !== UserRole.COMMON_USER) {
      throw new BadRequestError('Perfil de usuário inválido');
    }
  }
}
