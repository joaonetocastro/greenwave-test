import { buildApp } from '../../../src/infrastructure/http/app';
import { logger } from '../../../src/shared/logger';
import { makeHttpDependencies } from '../../utils/factories';

function makeSut() {
  const log = jest.spyOn(logger, 'info').mockReturnValue(logger);
  return { app: buildApp(makeHttpDependencies()), log };
}

afterEach(() => jest.restoreAllMocks());

it.each([
  ['/docs/json?source=test&limit=10', 200],
  ['/rota-inexistente?source=test', 404],
])('registra método, URL, resposta e duração de %s', async (url, statusCode) => {
  const { app, log } = makeSut();
  try {
    const response = await app.inject({ method: 'GET', url, headers: { authorization: 'Bearer secret' } });
    expect(response.statusCode).toBe(statusCode);
    expect(log).toHaveBeenCalledWith('Requisição HTTP concluída', {
      method: 'GET', url, statusCode, durationMs: expect.any(Number),
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain('Bearer secret');
  } finally {
    await app.close();
  }
});


it.each(['/health/live', '/health/ready?source=probe'])('não registra acesso ao healthcheck %s', async (url) => {
  const { app, log } = makeSut();
  try {
    expect((await app.inject({ method: 'GET', url })).statusCode).toBe(200);
    expect(log).not.toHaveBeenCalled();
  } finally {
    await app.close();
  }
});
