import { Prisma, PrismaClient } from '@prisma/client';
import { ReservationFilters, ReservationInput, ReservationRepository } from '../../application/ports/reservation-repository';
import { ConflictError } from '../../shared/errors';

export class PrismaReservationRepository implements ReservationRepository {
  constructor(private readonly prisma: PrismaClient) {}
  async roomIsActive(id: string) {
    const room = await this.prisma.room.findUnique({ where: { id }, select: { active: true } });
    return room?.active ?? null;
  }
  async listActiveIntervals(roomId: string, startAt: Date, endAt: Date) {
    return this.prisma.reservation.findMany({ where: { roomId, status: 'ACTIVE', startAt: { lt: endAt }, endAt: { gt: startAt } }, select: { startAt: true, endAt: true }, orderBy: [{ startAt: 'asc' }, { id: 'asc' }] });
  }
  async hasConflict(input: ReservationInput) {
    return (await this.prisma.reservation.count({ where: { roomId: input.roomId, status: 'ACTIVE', startAt: { lt: input.endAt }, endAt: { gt: input.startAt } } })) > 0;
  }
  async create(input: ReservationInput) {
    try { return await this.prisma.reservation.create({ data: input }); }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && (JSON.stringify(error.meta ?? {}).includes('reservations_no_overlap') || error.message.includes('reservations_no_overlap'))) throw new ConflictError('Horário já reservado para esta sala');
      throw error;
    }
  }
  async list(filters: ReservationFilters) {
    const where: Prisma.ReservationWhereInput = { roomId: filters.roomId, userId: filters.userId, ...(filters.startAt ? { endAt: { gt: filters.startAt } } : {}), ...(filters.endAt ? { startAt: { lt: filters.endAt } } : {}) };
    const [reservations, total] = await Promise.all([this.prisma.reservation.findMany({ where, include: { room: true }, skip: filters.offset, take: filters.limit, orderBy: [{ startAt: 'asc' }, { id: 'asc' }] }), this.prisma.reservation.count({ where })]);
    return { reservations, total };
  }
}
