import { FastifyPluginAsync } from 'fastify';
import { healthLiveSchema, healthReadySchema } from './schemas/health';
import { logger } from '../../../shared/logger';

export const healthRoutes: FastifyPluginAsync<{
  checkDatabase: () => Promise<unknown>;
}> = async (app, { checkDatabase }) => {
  app.get('/health/live', {
    schema: healthLiveSchema,
  }, async () => ({ status: 'ok' }));

  app.get('/health/ready', {
    schema: healthReadySchema,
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
