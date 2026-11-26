import jwt from 'jsonwebtoken';
import { TokenPayload, TokenService } from '../../application/ports/token-service';
import { UserRole } from '../../domain/user';
import { UnauthorizedError } from '../../shared/errors';

export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {
    if (!secret) throw new Error('JWT_SECRET é obrigatório');
  }

  encode(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { algorithm: 'HS256', expiresIn: '3d' });
  }

  verify(token: string): TokenPayload {
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
      if (typeof payload === 'string' || typeof payload.sub !== 'string' || !payload.sub ||
          !Object.values(UserRole).includes(payload.role)) {
        throw new Error('Payload inválido');
      }
      return { sub: payload.sub, role: payload.role };
    } catch {
      throw new UnauthorizedError('Token inválido ou expirado');
    }
  }
}
