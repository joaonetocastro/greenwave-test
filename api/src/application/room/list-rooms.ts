import { BadRequestError } from '../../shared/errors';
import { RoomRepository } from '../ports/room-repository';

export class ListRoomsUsecase {
  constructor(private readonly repository: RoomRepository) {}

  async execute(limit: number, offset: number) {
    this.validateInput(limit, offset);
    const { rooms, total } = await this.repository.list(limit, offset);
    return { rooms, total, limit, offset };
  }

  private validateInput(limit: number, offset: number): void {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestError('O limite deve ser um inteiro entre 1 e 100');
    }
    if (!Number.isInteger(offset) || offset < 0 || offset > 2147483647) {
      throw new BadRequestError('O deslocamento deve ser um inteiro não negativo');
    }
  }
}
