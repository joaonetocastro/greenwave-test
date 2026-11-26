import { makeUserRepositoryMock, makePasswordCryptMock, makeTokenServiceMock } from '../../utils/factories';
import { LoginUserUseCase } from '../../../src/application/user/login-user';
import { UserRole } from '../../../src/domain/user';
import { UnauthorizedError } from '../../../src/shared/errors';

function makeSut() {
  const repository = makeUserRepositoryMock();
  const passwordCrypt = makePasswordCryptMock();
  const tokens = makeTokenServiceMock();
  return { sut: new LoginUserUseCase(repository, passwordCrypt, tokens), repository, passwordCrypt, tokens };
}

describe('login', () => {
  it('gera token com id e role para credenciais válidas', async () => {
    const { sut, repository, passwordCrypt, tokens } = makeSut();
    repository.findCredentialsByUsername.mockResolvedValue({ id: 'id', username: 'ana', role: UserRole.ADMIN, passwordHash: 'hash' });
    passwordCrypt.compare.mockResolvedValue(true);
    tokens.encode.mockReturnValue('token');
    await expect(sut.execute({ username: 'ana', password: 'senha' })).resolves.toEqual({ token: 'token' });
    expect(passwordCrypt.compare).toHaveBeenCalledWith('senha', 'hash');
    expect(tokens.encode).toHaveBeenCalledWith({ sub: 'id', role: UserRole.ADMIN });
  });

  it('rejeita usuário inexistente', async () => {
    const { sut, repository, tokens } = makeSut();
    repository.findCredentialsByUsername.mockResolvedValue(null);
    await expect(sut.execute({ username: 'ana', password: 'senha' })).rejects.toBeInstanceOf(UnauthorizedError);
    expect(tokens.encode).not.toHaveBeenCalled();
  });

  it('rejeita senha incorreta', async () => {
    const { sut, repository, passwordCrypt, tokens } = makeSut();
    repository.findCredentialsByUsername.mockResolvedValue({ id: 'id', username: 'ana', role: UserRole.COMMON_USER, passwordHash: 'hash' });
    passwordCrypt.compare.mockResolvedValue(false);
    await expect(sut.execute({ username: 'ana', password: 'errada' })).rejects.toBeInstanceOf(UnauthorizedError);
    expect(tokens.encode).not.toHaveBeenCalled();
  });
});
