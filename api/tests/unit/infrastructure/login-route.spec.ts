import { makeHttpDependencies } from '../../utils/factories';
import { buildApp } from '../../../src/infrastructure/http/app';
import { UnauthorizedError } from '../../../src/shared/errors';

function makeSut() {
  const dependencies = makeHttpDependencies();
  return { app: buildApp(dependencies), loginUser: dependencies.loginUser };
}

describe('POST /login', () => {
  it('retorna o token para credenciais válidas', async () => {
    const { app, loginUser } = makeSut();
    loginUser.execute.mockResolvedValue({ token: 'jwt' });
    const payload = { username: 'ana', password: 'senha' };
    const response = await app.inject({ method: 'POST', url: '/login', payload });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ token: 'jwt' });
    expect(loginUser.execute).toHaveBeenCalledWith(payload);
    await app.close();
  });
  it('responde 401 para credenciais inválidas', async () => {
    const { app, loginUser } = makeSut();
    loginUser.execute.mockRejectedValue(new UnauthorizedError('Usuário ou senha inválidos'));
    const response = await app.inject({ method: 'POST', url: '/login', payload: { username: 'ana', password: 'errada' } });
    expect(response.statusCode).toBe(401);
    await app.close();
  });
  it('valida a entrada', async () => {
    const { app, loginUser } = makeSut();
    const response = await app.inject({ method: 'POST', url: '/login', payload: { username: 'ana' } });
    expect(response.statusCode).toBe(400);
    expect(loginUser.execute).not.toHaveBeenCalled();
    await app.close();
  });
});
