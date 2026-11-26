import { makeHttpDependencies } from '../../utils/factories';
import { buildApp } from '../../../src/infrastructure/http/app';

function makeSut(databaseAvailable = true) {
  const dependencies = makeHttpDependencies();
  if (!databaseAvailable) dependencies.checkDatabase.mockRejectedValue(new Error('database unavailable'));
  return { app: buildApp(dependencies), checkDatabase: dependencies.checkDatabase };
}

describe('healthcheck', () => {
  it('informa que o processo está ativo sem consultar o banco', async () => {
    const { app, checkDatabase } = makeSut();
    const response = await app.inject({ method: 'GET', url: '/health/live' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
    expect(checkDatabase).not.toHaveBeenCalled();
    await app.close();
  });

  it('informa que a API está pronta quando o banco responde', async () => {
    const { app, checkDatabase } = makeSut();
    const response = await app.inject({ method: 'GET', url: '/health/ready' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
    expect(checkDatabase).toHaveBeenCalledTimes(1);
    await app.close();
  });

  it('informa indisponibilidade quando o banco não responde', async () => {
    const { app } = makeSut(false);
    const response = await app.inject({ method: 'GET', url: '/health/ready' });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: 'unavailable' });
    await app.close();
  });
});
