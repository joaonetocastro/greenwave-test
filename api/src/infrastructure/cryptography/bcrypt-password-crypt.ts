import bcrypt from 'bcrypt';
import { PasswordCrypt } from '../../application/ports/password-crypt';
import { UnprocessableEntityError } from '../../shared/errors';

export class BcryptPasswordCrypt implements PasswordCrypt {
  async hash(password: string): Promise<string> {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new UnprocessableEntityError('A senha deve ter no máximo 72 bytes');
    }
    return bcrypt.hash(password, 12);
  }
  async compare(password: string, hash: string): Promise<boolean> {
    if (Buffer.byteLength(password, 'utf8') > 72) return false;
    return bcrypt.compare(password, hash);
  }
}
