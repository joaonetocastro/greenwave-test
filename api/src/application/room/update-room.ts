import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { validateIsUUID, validateIsBoolean, validateIsString, validateNotNull, validateNotUndefined, validateIsObject, validateStringLength } from '../../shared/validators';
import { BadRequestError, NotFoundError } from '../../shared/errors';
import { RoomInput, RoomRepository } from '../ports/room-repository';

export class UpdateRoomUsecase {
  constructor(private readonly repository: RoomRepository) {}

  async execute(id: string, input: Partial<RoomInput>) {
    try {
      this.validateInput(id, input);
      const room = await this.repository.update(id, input);
      if (!room) throw new NotFoundError('Sala não encontrada');
      return room;
    } catch (error) {
      if (!(error instanceof AppError)) logger.error('Falha inesperada no caso de uso', { operation: 'update.room', errorType: error instanceof Error ? error.name : 'UnknownError' });
      throw error;
    }
  }

  private validateInput(id: string, input: Partial<RoomInput>): void {
    validateIsUUID(id, new BadRequestError('Identificador da sala inválido'));
    validateNotUndefined(input, new BadRequestError('Dados obrigatórios'));
    validateNotNull(input, new BadRequestError('Dados obrigatórios'));
    validateIsObject(input, [], ['name', 'capacity', 'location', 'active'], new BadRequestError('Dados da sala inválidos'));
    if (!Object.values(input).some((value) => value !== undefined)) {
      throw new BadRequestError('Informe pelo menos um campo');
    }
    if (input.name !== undefined) {
      validateIsString(input.name, new BadRequestError('Nome da sala inválido'));
      validateStringLength(input.name, 1, 100, new BadRequestError('O nome da sala deve ter entre 1 e 100 caracteres'));
      if (!input.name.trim()) throw new BadRequestError('O nome da sala deve ter entre 1 e 100 caracteres');
    }
    if (input.capacity !== undefined && (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 2147483647)) {
      throw new BadRequestError('A capacidade deve ser um inteiro positivo');
    }
    if (input.location !== undefined) {
      validateIsString(input.location, new BadRequestError('Localização inválida'));
      validateStringLength(input.location, 1, 255, new BadRequestError('A localização deve ter entre 1 e 255 caracteres'));
      if (!input.location.trim()) throw new BadRequestError('A localização deve ter entre 1 e 255 caracteres');
    }
    if (input.active !== undefined) validateIsBoolean(input.active, new BadRequestError('O status da sala deve ser booleano'));
  }
}
