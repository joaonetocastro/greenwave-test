import bcrypt from 'bcrypt';
import { BcryptPasswordHasher } from '../../../src/infrastructure/cryptography/bcrypt-password-hasher';
import { UnprocessableEntityError } from '../../../src/shared/errors';

describe('bcrypt', () => {
  it('gera hash verificável sem armazenar a senha', async () => {
    const hasher = new BcryptPasswordHasher();
    const hash = await hasher.hash('senha-segura');
    expect(hash).not.toBe('senha-segura');
    expect(await bcrypt.compare('senha-segura', hash)).toBe(true);
    expect(await bcrypt.compare('outra', hash)).toBe(false);
  });

  it('rejeita senhas que seriam truncadas pelo bcrypt', async () => {
    await expect(new BcryptPasswordHasher().hash('á'.repeat(37))).rejects.toBeInstanceOf(UnprocessableEntityError);
  });
});

