import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { validateIsBoolean, validateIsString, validateNotNull, validateNotUndefined, validateIsObject, validateStringLength } from '../../shared/validators';
import { BadRequestError } from '../../shared/errors';
import { RoomInput, RoomRepository } from '../ports/room-repository';

export class CreateRoomUsecase {
  constructor(private readonly repository: RoomRepository) {}

  async execute(input: RoomInput) {
    try {
      this.validateInput(input);
      return await this.repository.create(input);
    } catch (error) {
      if (!(error instanceof AppError)) logger.error('Falha inesperada no caso de uso', { operation: 'create.room', errorType: error instanceof Error ? error.name : 'UnknownError' });
      throw error;
    }
  }

  private validateInput(input: RoomInput): void {
    validateNotUndefined(input, new BadRequestError('Dados obrigatórios'));
    validateNotNull(input, new BadRequestError('Dados obrigatórios'));
    validateIsObject(input, ['name', 'capacity', 'location'], ['name', 'capacity', 'location', 'active'], new BadRequestError('Dados da sala inválidos'));
    validateIsString(input.name, new BadRequestError('Nome da sala inválido'));
    validateStringLength(input.name, 1, 100, new BadRequestError('O nome da sala deve ter entre 1 e 100 caracteres'));
    if (!input.name.trim()) throw new BadRequestError('O nome da sala deve ter entre 1 e 100 caracteres');
    if (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 2147483647) {
      throw new BadRequestError('A capacidade deve ser um inteiro positivo');
    }
    validateIsString(input.location, new BadRequestError('Localização inválida'));
    validateStringLength(input.location, 1, 255, new BadRequestError('A localização deve ter entre 1 e 255 caracteres'));
    if (!input.location.trim()) throw new BadRequestError('A localização deve ter entre 1 e 255 caracteres');
    if (input.active !== undefined) validateIsBoolean(input.active, new BadRequestError('O status da sala deve ser booleano'));
  }
}
