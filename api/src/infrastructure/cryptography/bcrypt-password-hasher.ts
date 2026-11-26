import bcrypt from 'bcrypt';
import { PasswordHasher } from '../../application/ports/password-hasher';
import { UnprocessableEntityError } from '../../shared/errors';

export class BcryptPasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new UnprocessableEntityError('A senha deve ter no máximo 72 bytes');
    }
    return bcrypt.hash(password, 12);
  }
}
