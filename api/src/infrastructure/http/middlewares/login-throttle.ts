import { createHash } from 'node:crypto';
import { FastifyReply, FastifyRequest } from 'fastify';
import { Cache } from '../../../application/ports/cache';
import { logger } from '../../../shared/logger';
import { LoginBody } from '../routes/schemas/users';

const WINDOW_MS = 60_000;
type Counter = { count: number; ttlMs: number };

export function loginThrottle(cache: Cache) {

  return async (request: FastifyRequest<{ Body: LoginBody }>, reply: FastifyReply): Promise<void> => {
    const hash = (value: string) => createHash('sha256').update(value).digest('hex');
    let ip: Counter;
    let user: Counter;
    try {
      [ip, user] = await Promise.all([
        cache.incrementWithExpiry(`login:ip:${hash(request.ip)}`, WINDOW_MS),
        cache.incrementWithExpiry(`login:user:${hash(request.body.username)}`, WINDOW_MS),
      ]);
    } catch (error) {
      logger.error('Falha no throttling de login', { errorType: error instanceof Error ? error.name : 'UnknownError' });
      await reply.code(503).send({ message: 'Serviço de autenticação temporariamente indisponível' });
      return;
    }
    if (ip.count > 10 || user.count > 5) {
      const wait = Math.max(ip.count > 10 ? ip.ttlMs : 0, user.count > 5 ? user.ttlMs : 0);
      const retryAfterSeconds = Math.max(1, Math.ceil(wait / 1000));
      await reply.header('Retry-After', String(retryAfterSeconds)).code(429).send({ message: 'Muitas tentativas de login. Tente novamente mais tarde' });
    }
  };
}
