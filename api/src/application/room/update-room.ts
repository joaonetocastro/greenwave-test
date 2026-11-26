import { NotFoundError } from '../../shared/errors';
import { RoomInput, RoomRepository } from '../ports/room-repository';

export class UpdateRoomUsecase {
  constructor(private readonly repository: RoomRepository) {}

  async execute(id: string, input: Partial<RoomInput>) {
    const room = await this.repository.update(id, input);
    if (!room) throw new NotFoundError('Sala não encontrada');
    return room;
  }
}
