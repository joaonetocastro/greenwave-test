import { makeUserRepositoryMock, makePasswordCryptMock } from '../../utils/factories';
import { CreateUserUsecase } from '../../../src/application/user/create-user';
import { UserRole } from '../../../src/domain/user';
import { ConflictError, ForbiddenError } from '../../../src/shared/errors';

const user = { id: '1', username: 'ana', role: UserRole.COMMON_USER };

function makeSut() {
  const repository = makeUserRepositoryMock();
  const passwordCrypt = makePasswordCryptMock();
  return { sut: new CreateUserUsecase(repository, passwordCrypt), repository, passwordCrypt };
}

describe('criação de usuário', () => {
  it('persiste apenas o hash da senha', async () => {
    const { sut, repository, passwordCrypt } = makeSut();
    repository.findUserByUsername.mockResolvedValue(null);
    passwordCrypt.hash.mockResolvedValue('hash');
    repository.createUser.mockResolvedValue(user);
    await expect(sut.execute({ username: 'ana', password: 'senha' })).resolves.toEqual(user);
    expect(passwordCrypt.hash).toHaveBeenCalledWith('senha');
    expect(repository.createUser).toHaveBeenCalledWith({ username: 'ana', passwordHash: 'hash', role: UserRole.COMMON_USER });
  });

  it('encaminha o role informado ao repositório', async () => {
    const { sut, repository, passwordCrypt } = makeSut();
    repository.findUserByUsername.mockResolvedValue(null);
    passwordCrypt.hash.mockResolvedValue('hash');
    repository.createUser.mockResolvedValue({ ...user, role: UserRole.ADMIN });
    await sut.execute({ username: 'ana', password: 'senha', role: UserRole.ADMIN }, { sub: 'admin', role: UserRole.ADMIN });
    expect(repository.createUser).toHaveBeenCalledWith({ username: 'ana', passwordHash: 'hash', role: UserRole.ADMIN });
  });

  it.each([undefined, { sub: 'user', role: UserRole.COMMON_USER }])('impede criação de admin sem autorização', async (actor) => {
    const { sut, repository } = makeSut();
    await expect(sut.execute({ username: 'ana', password: 'senha', role: UserRole.ADMIN }, actor)).rejects.toBeInstanceOf(ForbiddenError);
    expect(repository.createUser).not.toHaveBeenCalled();
  });

  it('rejeita usuário existente sem gerar hash', async () => {
    const { sut, repository, passwordCrypt } = makeSut();
    repository.findUserByUsername.mockResolvedValue(user);
    await expect(sut.execute({ username: 'ana', password: 'senha' })).rejects.toBeInstanceOf(ConflictError);
    expect(passwordCrypt.hash).not.toHaveBeenCalled();
    expect(repository.createUser).not.toHaveBeenCalled();
  });
});

