import { authenticate } from '../../../src/infrastructure/http/middlewares/authenticate';
import { CreateUserUsecase } from '../../../src/application/user/create-user';
import { makeUserRepositoryMock, makePasswordCryptMock } from '../../utils/factories';
import { makeHttpDependencies } from '../../utils/factories';
import { buildApp } from '../../../src/infrastructure/http/app';
import { UserRole } from '../../../src/domain/user';
import { ConflictError, UnprocessableEntityError } from '../../../src/shared/errors';

function makeSut() {
  const dependencies = makeHttpDependencies();
  return { app: buildApp(dependencies), createUser: dependencies.createUser, auth: dependencies.auth };
}

describe('POST /users', () => {
  it('cria usuário sem retornar a senha', async () => {
    const { app, createUser } = makeSut();
    createUser.execute.mockResolvedValue({ id: 'id', username: 'ana', role: UserRole.COMMON_USER });
    const response = await app.inject({ method: 'POST', url: '/users', payload: { username: 'ana', password: 'senha' } });
    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ id: 'id', username: 'ana', role: 'COMMON_USER' });
    expect(createUser.execute).toHaveBeenCalledWith({ username: 'ana', password: 'senha' }, null);
    await app.close();
  });

  it('aceita e encaminha o role informado', async () => {
    const { app, createUser, auth } = makeSut();
    auth.mockImplementation(async (request: any) => { request.auth = { sub: 'admin', role: UserRole.ADMIN }; });
    createUser.execute.mockResolvedValue({ id: 'id', username: 'ana', role: UserRole.ADMIN });
    const payload = { username: 'ana', password: 'senha', role: UserRole.ADMIN };
    const response = await app.inject({ method: 'POST', url: '/users', payload });
    expect(response.statusCode).toBe(201);
    expect(response.json().role).toBe('ADMIN');
    expect(createUser.execute).toHaveBeenCalledWith(payload, { sub: 'admin', role: UserRole.ADMIN });
    await app.close();
  });

  it('rejeita um role inválido', async () => {
    const { app, createUser } = makeSut();
    const response = await app.inject({ method: 'POST', url: '/users', payload: { username: 'ana', password: 'senha', role: 'INVALID' } });
    expect(response.statusCode).toBe(400);
    expect(createUser.execute).not.toHaveBeenCalled();
    await app.close();
  });

  it('rejeita dados inválidos antes de chamar o caso de uso', async () => {
    const { app, createUser } = makeSut();
    const response = await app.inject({ method: 'POST', url: '/users', payload: { username: '', password: '' } });
    expect(response.statusCode).toBe(400);
    expect(createUser.execute).not.toHaveBeenCalled();
    await app.close();
  });

  it.each([[new ConflictError('Usuário já existe'), 409], [new UnprocessableEntityError('Senha inválida'), 422]])(
    'retorna erros do caso de uso', async (error, status) => {
      const { app, createUser } = makeSut();
      createUser.execute.mockRejectedValue(error);
      const response = await app.inject({ method: 'POST', url: '/users', payload: { username: 'ana', password: 'senha' } });
      expect(response.statusCode).toBe(status);
      expect(response.json()).toEqual({ message: error.message });
      await app.close();
    },
  );

  it('documenta a rota no OpenAPI', async () => {
    const { app } = makeSut();
    const response = await app.inject({ method: 'GET', url: '/docs/json' });
    expect(response.json().paths['/users'].post).toBeDefined();
    await app.close();
  });
});

describe('autorização para criar administradores', () => {
  it.each([['sem token', undefined, 401], ['usuário comum', 'common', 403], ['administrador', 'admin', 201]] as const)(
    '%s', async (_label, token, expected) => {
      const dependencies = makeHttpDependencies();
      const repository = makeUserRepositoryMock();
      repository.findUserByUsername.mockResolvedValue(null);
      repository.createUser.mockResolvedValue({ id: 'id', username: 'novo', role: UserRole.ADMIN });
      const crypt = makePasswordCryptMock();
      crypt.hash.mockResolvedValue('hash');
      const app = buildApp({ ...dependencies, createUser: new CreateUserUsecase(repository, crypt), auth: authenticate({ verify: () => ({ sub: 'actor', role: token === 'admin' ? UserRole.ADMIN : UserRole.COMMON_USER }) }) });
      const response = await app.inject({ method: 'POST', url: '/users', headers: token ? { authorization: `Bearer ${token}` } : {}, payload: { username: 'novo', password: 'senha', role: 'ADMIN' } });
      expect(response.statusCode).toBe(expected);
      expect(repository.createUser).toHaveBeenCalledTimes(expected === 201 ? 1 : 0);
      await app.close();
    },
  );
});
