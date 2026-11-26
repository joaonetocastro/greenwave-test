import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../../../shared/errors/app-error';
import { logger } from '../../../shared/logger';

export function errorHandler(error: FastifyError | AppError, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({ message: error.message });
  }

  if (error.code?.startsWith('FST_') && error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
    return reply.status(error.statusCode).send({ message: error.message });
  }

  logger.error('Erro inesperado na requisição', {
    error: error.stack || error.message,
    method: request.method,
    url: request.url,
  });
  return reply.status(500).send({ message: 'Erro interno do servidor' });
}
