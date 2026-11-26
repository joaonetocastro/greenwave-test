import { FastifyRequest } from 'fastify';
import { TokenPayload, TokenService } from '../../../application/ports/token-service';
import { UserRole } from '../../../domain/user';
import { ForbiddenError, UnauthorizedError } from '../../../shared/errors';

declare module 'fastify' {
  interface FastifyRequest { auth: TokenPayload | null }
}

export function authenticate(tokens: Pick<TokenService, 'verify'>) {
  return async (request: FastifyRequest) => {
    const match = /^Bearer\s+(\S+)$/i.exec(request.headers.authorization ?? '');
    if (!match) throw new UnauthorizedError('Token Bearer é obrigatório');
    request.auth = tokens.verify(match[1]);
  };
}

export async function requireAdmin(request: FastifyRequest) {
  if (request.auth?.role !== UserRole.ADMIN) throw new ForbiddenError();
}
