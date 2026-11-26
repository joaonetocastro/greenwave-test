import { RoomRepository } from '../ports/room-repository';

export class ListRoomsUsecase {
  constructor(private readonly repository: RoomRepository) {}

  async execute(limit: number, offset: number) {
    const { rooms, total } = await this.repository.list(limit, offset);
    return { rooms, total, limit, offset };
  }
}
