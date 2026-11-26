import { UserRole } from '../../domain/user';

export interface TokenPayload {
  sub: string;
  role: UserRole;
}

export interface TokenService {
  encode(payload: TokenPayload): string;
  verify(token: string): TokenPayload;
}
