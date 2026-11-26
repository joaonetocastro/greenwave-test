import { Prisma, PrismaClient } from '@prisma/client';
import { RoomInput, RoomRepository } from '../../application/ports/room-repository';
import { Room } from '../../domain/room';

export class PrismaRoomRepository implements RoomRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: RoomInput): Promise<Room> {
    return this.prisma.room.create({ data: input });
  }

  async update(id: string, input: Partial<RoomInput>): Promise<Room | null> {
    try {
      return await this.prisma.room.update({ where: { id }, data: input });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return null;
      throw error;
    }
  }

  async list(limit: number, offset: number): Promise<{ rooms: Room[]; total: number }> {
    const [rooms, total] = await Promise.all([
      this.prisma.room.findMany({ skip: offset, take: limit, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }),
      this.prisma.room.count(),
    ]);
    return { rooms, total };
  }
}
