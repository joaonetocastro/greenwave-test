import { BadRequestError, ForbiddenError } from '../../../src/shared/errors';
import { validateIsBoolean, validateIsString, validateIsUUID, validateNotNull, validateNotUndefined, validateIsObject, validateStringLength, validateIsDate, validateIsDateGreaterThan, validateMatchesRegex } from '../../../src/shared/validators';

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

  it('valida datas e exige que a data final seja posterior', () => {
    const start = new Date('2030-01-01T10:00:00Z');
    const end = new Date('2030-01-01T11:00:00Z');
    expect(() => validateIsDate(start, error)).not.toThrow();
    expect(() => validateIsDate(new Date('inválido'), error)).toThrow(error);
    expect(() => validateIsDate('2030-01-01', error)).toThrow(error);
    expect(() => validateIsDateGreaterThan(end, start, error)).not.toThrow();
    expect(() => validateIsDateGreaterThan(start, start, error)).toThrow(error);
    expect(() => validateIsDateGreaterThan(start, end, error)).toThrow(error);
  });

  it('valida expressão regular sem depender do estado de expressões globais', () => {
    const regex = /^\d{4}-\d{2}-\d{2}$/g;
    expect(() => validateMatchesRegex('2030-01-01', regex, error)).not.toThrow();
    expect(() => validateMatchesRegex('2030-01-01', regex, error)).not.toThrow();
    expect(() => validateMatchesRegex('01/01/2030', regex, error)).toThrow(error);
  });

  it('valida limites de tamanho da string', () => {
    expect(() => validateStringLength('a', 1, 3, error)).not.toThrow();
    expect(() => validateStringLength('abc', 1, 3, error)).not.toThrow();
    expect(() => validateStringLength('', 1, 3, error)).toThrow(error);
    expect(() => validateStringLength('abcd', 1, 3, error)).toThrow(error);
  });

});
