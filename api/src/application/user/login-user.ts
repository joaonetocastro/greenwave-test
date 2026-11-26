import { UnauthorizedError } from '../../shared/errors';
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
    const user = await this.userRepository.findCredentialsByUsername(input.username);
    if (!user || !(await this.passwordCrypt.compare(input.password, user.passwordHash))) {
      throw new UnauthorizedError('Usuário ou senha inválidos');
    }
    return { token: this.tokenService.encode({ sub: user.id, role: user.role }) };
  }
}
