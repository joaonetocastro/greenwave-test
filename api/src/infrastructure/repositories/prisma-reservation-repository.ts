import { Prisma, PrismaClient } from '@prisma/client';
import { ReservationFilters, ReservationInput, ReservationRepository } from '../../application/ports/reservation-repository';
import { ConflictError } from '../../shared/errors';

export class PrismaReservationRepository implements ReservationRepository {
  constructor(private readonly prisma: PrismaClient | Prisma.TransactionClient) {}
  async findById(id: string) { return this.prisma.reservation.findUnique({ where: { id } }); }
  async cancelIfEligible(id: string, earliestStart: Date) {
    const result = await this.prisma.reservation.updateMany({ where: { id, status: 'ACTIVE', startAt: { gte: earliestStart } }, data: { status: 'CANCELLED' } });
    return result.count === 1;
  }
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
  async countFutureActive(userId: string, now: Date) {
    return this.prisma.reservation.count({ where: { userId, status: 'ACTIVE', startAt: { gt: now } } });
  }
  async create(input: ReservationInput) {
    return this.prisma.reservation.create({ data: input });
  }
  async withUserLock<T>(userId: string, operation: (repository: ReservationRepository) => Promise<T>): Promise<T> {
    if (!('$transaction' in this.prisma)) throw new Error('Não é possível iniciar outra transação dentro de uma transação');
    try {
      return await this.prisma.$transaction(async (transaction) => {
        await transaction.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
        return operation(new PrismaReservationRepository(transaction));
      });
    } catch (error) {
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
