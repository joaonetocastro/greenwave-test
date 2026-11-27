import { FastifyReply, FastifyRequest } from 'fastify';
import { logger } from '../../../shared/logger';

export async function logRequest(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  logger.info('Requisição HTTP concluída', {
    method: request.method,
    url: request.url,
    statusCode: reply.statusCode,
    durationMs: reply.elapsedTime,
  });
}
