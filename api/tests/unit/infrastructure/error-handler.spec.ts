import { z } from 'zod';
import { buildApp } from '../../../src/infrastructure/http/app';
import { AppError } from '../../../src/shared/errors/app-error';
import { BadRequestError } from '../../../src/shared/errors/bad-request-error';
import { UnauthorizedError } from '../../../src/shared/errors/unauthorized-error';
import { ForbiddenError } from '../../../src/shared/errors/forbidden-error';
import { NotFoundError } from '../../../src/shared/errors/not-found-error';
import { ConflictError } from '../../../src/shared/errors/conflict-error';
import { UnprocessableEntityError } from '../../../src/shared/errors/unprocessable-entity-error';

function makeSut() {
  const app = buildApp({ checkDatabase: async () => {}, createUser: { execute: jest.fn() } });
  app.get('/app-error', async () => { throw new AppError('Recurso não encontrado', 404); });
  app.get('/unexpected-error', async () => { throw new Error('detalhe interno'); });
  app.post('/validation', { schema: { body: z.object({ name: z.string() }) } }, async () => ({ ok: true }));
  return app;
}

describe('tratamento de erros HTTP', () => {
  it('responde com o status e a mensagem do AppError', async () => {
    const app = makeSut();
    const response = await app.inject({ method: 'GET', url: '/app-error' });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: 'Recurso não encontrado' });
    await app.close();
  });

  it('oculta detalhes de erros inesperados', async () => {
    const app = makeSut();
    const response = await app.inject({ method: 'GET', url: '/unexpected-error' });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ message: 'Erro interno do servidor' });
    await app.close();
  });

  it('preserva o status de erros de validação', async () => {
    const app = makeSut();
    const response = await app.inject({ method: 'POST', url: '/validation', payload: {} });
    expect(response.statusCode).toBe(400);
    expect(response.json().message).toEqual(expect.any(String));
    await app.close();
  });
});

describe('erros HTTP da aplicação', () => {
  it.each([
    [BadRequestError, 400],
    [UnauthorizedError, 401],
    [ForbiddenError, 403],
    [NotFoundError, 404],
    [ConflictError, 409],
    [UnprocessableEntityError, 422],
  ])('responde com o status %s e mensagem informada', async (ErrorClass, status) => {
    const app = buildApp({ checkDatabase: async () => {}, createUser: { execute: jest.fn() } });
    app.get('/error', async () => { throw new ErrorClass('Mensagem personalizada'); });
    const response = await app.inject({ method: 'GET', url: '/error' });
    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual({ message: 'Mensagem personalizada' });
    await app.close();
  });
});
