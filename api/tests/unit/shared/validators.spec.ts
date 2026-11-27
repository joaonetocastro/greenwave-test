import { BadRequestError, ForbiddenError } from '../../../src/shared/errors';
import { validateIsBoolean, validateIsString, validateIsUUID, validateNotNull, validateNotUndefined, validateIsObject, validateStringLength } from '../../../src/shared/validators';

describe('validadores', () => {
  const error = new BadRequestError('Valor inválido');
  it('aceita valores válidos sem alterá-los', () => {
    expect(() => validateIsBoolean(false, error)).not.toThrow();
    expect(() => validateIsString('', error)).not.toThrow();
    expect(() => validateNotUndefined(null, error)).not.toThrow();
    expect(() => validateNotNull(undefined, error)).not.toThrow();
    expect(() => validateIsUUID('5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', error)).not.toThrow();
  });

  it.each([
    () => validateIsBoolean('true', error),
    () => validateIsString(1, error),
    () => validateNotUndefined(undefined, error),
    () => validateNotNull(null, error),
    () => validateIsUUID('inválido', error),
  ])('lança erro de aplicação para valor inválido', (validate) => {
    expect(validate).toThrow(BadRequestError);
  });

  it('lança a própria instância de erro informada', () => {
    const error = new ForbiddenError('Mensagem específica');
    try {
      validateIsBoolean(null, error);
      throw new Error('Validação deveria falhar');
    } catch (received) {
      expect(received).toBe(error);
    }
  });


  it('valida objeto, campos obrigatórios e campos permitidos', () => {
    expect(() => validateIsObject({ name: 'Sala', active: false }, ['name'], ['name', 'active'], error)).not.toThrow();
    expect(() => validateIsObject({}, ['name'], ['name'], error)).toThrow(error);
    expect(() => validateIsObject({ name: 'Sala', extra: 1 }, ['name'], ['name'], error)).toThrow(error);
    expect(() => validateIsObject(null, [], [], error)).toThrow(error);
    expect(() => validateIsObject([], [], [], error)).toThrow(error);
  });

  it('valida limites de tamanho da string', () => {
    expect(() => validateStringLength('a', 1, 3, error)).not.toThrow();
    expect(() => validateStringLength('abc', 1, 3, error)).not.toThrow();
    expect(() => validateStringLength('', 1, 3, error)).toThrow(error);
    expect(() => validateStringLength('abcd', 1, 3, error)).toThrow(error);
  });

});
