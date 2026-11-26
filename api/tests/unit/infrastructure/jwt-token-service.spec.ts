import jwt from 'jsonwebtoken';
import { JwtTokenService } from '../../../src/infrastructure/cryptography/jwt-token-service';
import { UserRole } from '../../../src/domain/user';
import { UnauthorizedError } from '../../../src/shared/errors';

function makeSut() { return new JwtTokenService('segredo-teste'); }

describe('JWT', () => {
  it('assina e verifica o payload', () => {
    const sut = makeSut();
    const payload = { sub: 'id', role: UserRole.ADMIN };
    expect(sut.verify(sut.encode(payload))).toEqual(payload);
  });
  it('define a expiração para três dias', () => {
    const token = makeSut().encode({ sub: 'id', role: UserRole.ADMIN });
    const payload = jwt.decode(token);
    expect(payload).not.toBeNull();
    if (!payload || typeof payload === 'string') throw new Error('Payload inválido');
    expect(payload.exp! - payload.iat!).toBe(3 * 24 * 60 * 60);
  });
  it('rejeita assinatura incorreta e token expirado', () => {
    const sut = makeSut();
    const invalid = jwt.sign({ sub: 'id', role: UserRole.ADMIN }, 'outro');
    const expired = jwt.sign({ sub: 'id', role: UserRole.ADMIN }, 'segredo-teste', { expiresIn: -1 });
    expect(() => sut.verify(invalid)).toThrow(UnauthorizedError);
    expect(() => sut.verify(expired)).toThrow(UnauthorizedError);
  });
});
