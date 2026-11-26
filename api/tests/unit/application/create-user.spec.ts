import { CreateUserUSecase } from '../../../src/application/user/create-user';
import { UserRole } from '../../../src/domain/user';
import { ConflictError } from '../../../src/shared/errors';

const user = { id: '1', username: 'ana', role: UserRole.COMMON_USER };

function makeSut() {
  const repository = { findUserByUsername: jest.fn(), createUser: jest.fn() };
  const hasher = { hash: jest.fn() };
  return { sut: new CreateUserUSecase(repository, hasher), repository, hasher };
}

describe('criação de usuário', () => {
  it('persiste apenas o hash da senha', async () => {
    const { sut, repository, hasher } = makeSut();
    repository.findUserByUsername.mockResolvedValue(null);
    hasher.hash.mockResolvedValue('hash');
    repository.createUser.mockResolvedValue(user);
    await expect(sut.execute({ username: 'ana', password: 'senha' })).resolves.toEqual(user);
    expect(hasher.hash).toHaveBeenCalledWith('senha');
    expect(repository.createUser).toHaveBeenCalledWith({ username: 'ana', passwordHash: 'hash', role: UserRole.COMMON_USER });
  });

  it('encaminha o role informado ao repositório', async () => {
    const { sut, repository, hasher } = makeSut();
    repository.findUserByUsername.mockResolvedValue(null);
    hasher.hash.mockResolvedValue('hash');
    repository.createUser.mockResolvedValue({ ...user, role: UserRole.ADMIN });
    await sut.execute({ username: 'ana', password: 'senha', role: UserRole.ADMIN });
    expect(repository.createUser).toHaveBeenCalledWith({ username: 'ana', passwordHash: 'hash', role: UserRole.ADMIN });
  });

  it('rejeita usuário existente sem gerar hash', async () => {
    const { sut, repository, hasher } = makeSut();
    repository.findUserByUsername.mockResolvedValue(user);
    await expect(sut.execute({ username: 'ana', password: 'senha' })).rejects.toBeInstanceOf(ConflictError);
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(repository.createUser).not.toHaveBeenCalled();
  });
});

