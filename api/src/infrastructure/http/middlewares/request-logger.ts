import { FastifyReply, FastifyRequest } from 'fastify';
import { logger } from '../../../shared/logger';

export async function logRequest(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (request.routeOptions.url === '/health/live' || request.routeOptions.url === '/health/ready') return;

  logger.info('Requisição HTTP concluída', {
    method: request.method,
    url: request.url,
    statusCode: reply.statusCode,
    durationMs: reply.elapsedTime,
  });
}
