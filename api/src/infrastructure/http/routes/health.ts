import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { logger } from '../../../shared/logger';

export const healthRoutes: FastifyPluginAsync<{
  checkDatabase: () => Promise<unknown>;
}> = async (app, { checkDatabase }) => {
  const response = z.object({ status: z.string() });

  app.get('/health/live', {
    schema: { tags: ['Healthcheck'], description: 'Verifica se o processo está ativo', response: { 200: response } },
  }, async () => ({ status: 'ok' }));

  app.get('/health/ready', {
    schema: { tags: ['Healthcheck'], description: 'Verifica a conexão com o dependencias externas', response: { 200: response, 503: response } },
  }, async (_request, reply) => {
    try {
      await checkDatabase();
      return { status: 'ok' };
    } catch (error) {
      logger.error('Falha na verificação do banco de dados', { error: String(error) });
      return reply.code(503).send({ status: 'unavailable' });
    }
  });
};
