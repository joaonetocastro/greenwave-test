import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { validateIsString, validateNotNull, validateNotUndefined, validateIsObject, validateStringLength } from '../../shared/validators';
import { BadRequestError, UnauthorizedError } from '../../shared/errors';
import { PasswordCrypt } from '../ports/password-crypt';
import { TokenService } from '../ports/token-service';
import { IUserRepository } from '../ports/user-repository';

export class LoginUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordCrypt: PasswordCrypt,
    private readonly tokenService: TokenService,
  ) {}

  async execute(input: { username: string; password: string }): Promise<{ token: string }> {
    try {
      this.validateInput(input);
      const user = await this.userRepository.findCredentialsByUsername(input.username);
      if (!user || !(await this.passwordCrypt.compare(input.password, user.passwordHash))) {
        throw new UnauthorizedError('Usuário ou senha inválidos');
      }
      return { token: this.tokenService.encode({ sub: user.id, role: user.role }) };
    } catch (error) {
      if (!(error instanceof AppError)) logger.error('Falha inesperada no caso de uso', { operation: 'login.user', errorType: error instanceof Error ? error.name : 'UnknownError' });
      throw error;
    }
  }

  private validateInput(input: { username: string; password: string }): void {
    validateNotUndefined(input, new BadRequestError('Dados obrigatórios'));
    validateNotNull(input, new BadRequestError('Dados obrigatórios'));
    validateIsObject(input, ['username', 'password'], ['username', 'password'], new BadRequestError('Dados de login inválidos'));
    validateIsString(input.username, new BadRequestError('Nome de usuário inválido'));
    validateStringLength(input.username, 1, 100, new BadRequestError('O nome de usuário deve ter entre 1 e 100 caracteres'));
    validateIsString(input.password, new BadRequestError('A senha é obrigatória'));
    validateStringLength(input.password, 1, Infinity, new BadRequestError('A senha é obrigatória'));
  }
}
