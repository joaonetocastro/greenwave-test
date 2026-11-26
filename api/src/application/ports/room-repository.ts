import { Room } from '../../domain/room';

export interface RoomInput {
  name: string;
  capacity: number;
  location: string;
  active?: boolean;
}

export interface RoomRepository {
  create(input: RoomInput): Promise<Room>;
  update(id: string, input: Partial<RoomInput>): Promise<Room | null>;
  list(limit: number, offset: number): Promise<{ rooms: Room[]; total: number }>;
}
