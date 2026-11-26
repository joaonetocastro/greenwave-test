import bcrypt from 'bcrypt';
import { BcryptPasswordCrypt } from '../../../src/infrastructure/cryptography/bcrypt-password-crypt';
import { UnprocessableEntityError } from '../../../src/shared/errors';

describe('bcrypt', () => {
  it('gera hash verificável sem armazenar a senha', async () => {
    const passwordCrypt = new BcryptPasswordCrypt();
    const hash = await passwordCrypt.hash('senha-segura');
    expect(hash).not.toBe('senha-segura');
    expect(await bcrypt.compare('senha-segura', hash)).toBe(true);
    expect(await bcrypt.compare('outra', hash)).toBe(false);
  });

  it('rejeita senhas que seriam truncadas pelo bcrypt', async () => {
    await expect(new BcryptPasswordCrypt().hash('á'.repeat(37))).rejects.toBeInstanceOf(UnprocessableEntityError);
  });
});

