import { RoomInput, RoomRepository } from '../ports/room-repository';

export class CreateRoomUsecase {
  constructor(private readonly repository: RoomRepository) {}

  execute(input: RoomInput) {
    return this.repository.create(input);
  }
}
