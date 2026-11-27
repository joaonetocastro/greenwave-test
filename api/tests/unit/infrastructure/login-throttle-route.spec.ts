import { buildApp } from '../../../src/infrastructure/http/app';
import { loginThrottle } from '../../../src/infrastructure/http/middlewares/login-throttle';
import { makeHttpDependencies } from '../../utils/factories';
import { logger } from '../../../src/shared/logger';

function makeSut() {
  const dependencies = makeHttpDependencies();
  const data = new Map<string, { count: number; expiresAt: number }>();
  const cache = {
    get: jest.fn(), set: jest.fn(), delete: jest.fn(),
    incrementWithExpiry: jest.fn(async (key: string, ttlMs: number) => {
      let entry = data.get(key);
      if (!entry || entry.expiresAt <= Date.now()) { entry = { count: 0, expiresAt: Date.now() + ttlMs }; data.set(key, entry); }
      return { count: ++entry.count, ttlMs: entry.expiresAt - Date.now() };
    }),
  };
  dependencies.loginUser.execute.mockResolvedValue({ token: 'jwt' });
  return { app: buildApp({ ...dependencies, throttle: loginThrottle(cache) }), cache, loginUser: dependencies.loginUser };
}
afterEach(() => jest.restoreAllMocks());

it('limita a sexta tentativa por usuário e mantém o prazo original', async () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
  const { app, loginUser } = makeSut();
  try {
    for (let i = 0; i < 5; i++) expect((await app.inject({ method: 'POST', url: '/login', payload: { username: 'ana', password: 'senha' } })).statusCode).toBe(200);
    now.mockReturnValue(1_030_000);
    const response = await app.inject({ method: 'POST', url: '/login', payload: { username: 'ana', password: 'senha' } });
    expect(response.statusCode).toBe(429);
    expect(response.headers['retry-after']).toBe('30');
    expect(loginUser.execute).toHaveBeenCalledTimes(5);
    now.mockReturnValue(1_060_000);
    expect((await app.inject({ method: 'POST', url: '/login', payload: { username: 'ana', password: 'senha' } })).statusCode).toBe(200);
  } finally { await app.close(); }
});

it('limita a décima primeira tentativa por IP mesmo com usuários diferentes', async () => {
  const { app } = makeSut();
  try {
    for (let i = 0; i < 10; i++) expect((await app.inject({ method: 'POST', url: '/login', payload: { username: `user${i}`, password: 'senha' } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/login', payload: { username: 'outro', password: 'senha' } })).statusCode).toBe(429);
  } finally { await app.close(); }
});

it('retorna 503 se o cache falhar', async () => {
  const { app, cache, loginUser } = makeSut();
  jest.spyOn(logger, 'error').mockReturnValue(logger);
  cache.incrementWithExpiry.mockRejectedValue(new Error('indisponível'));
  try {
    const response = await app.inject({ method: 'POST', url: '/login', payload: { username: 'ana', password: 'senha' } });
    expect(response.statusCode).toBe(503);
    expect(loginUser.execute).not.toHaveBeenCalled();
  } finally { await app.close(); }
});

it('não acessa o cache para corpo inválido ou outras rotas', async () => {
  const { app, cache } = makeSut();
  try {
    expect((await app.inject({ method: 'POST', url: '/login', payload: { username: 'ana' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/health/live' })).statusCode).toBe(200);
    expect(cache.incrementWithExpiry).not.toHaveBeenCalled();
  } finally { await app.close(); }
});
