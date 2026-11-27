import { availabilityKey } from '../cache-keys';
import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { z } from 'zod';
import { Cache } from '../ports/cache';
import { businessHour } from './business-hours';
import { ReservationRepository } from '../ports/reservation-repository';
import { BadRequestError, NotFoundError } from '../../shared/errors';
import { validateIsDate, validateIsString, validateIsUUID, validateMatchesRegex } from '../../shared/validators';

export class RoomAvailabilityUsecase {
  constructor(private readonly repository: ReservationRepository, private readonly cache: Cache) {}
  async execute(roomId: string, day: string) {
    try {
      this.validateInput(roomId, day);
      const key = availabilityKey(roomId, day);
      const active = await this.repository.roomIsActive(roomId);
      if (active === null) throw new NotFoundError('Sala não encontrada');
      try {
        const raw = await this.cache.get(key);
        if (raw !== null) {
          const schema = z.object({ roomId: z.string().uuid(), day: z.iso.date(), active: z.boolean(), available: z.array(z.object({ startAt: z.iso.datetime(), endAt: z.iso.datetime() })) });
          const cached = schema.safeParse(JSON.parse(raw));
          if (cached.success && cached.data.roomId === roomId && cached.data.day === day && cached.data.active === active) {
            return { ...cached.data, available: cached.data.available.map(({ startAt, endAt }) => ({ startAt: new Date(startAt), endAt: new Date(endAt) })) };
          }
        }
      } catch (error) {
        logger.error('Falha ao consultar cache de disponibilidade', { errorType: error instanceof Error ? error.name : 'UnknownError' });
      }
      const start = businessHour(day, 7);
      const end = businessHour(day, 20);
      const available: { startAt: Date; endAt: Date }[] = [];
      if (active) {
        const reservations = await this.repository.listActiveIntervals(roomId, start, end);
        let cursor = start.getTime();
        for (const reservation of reservations) {
          const busyStart = Math.max(start.getTime(), reservation.startAt.getTime());
          const busyEnd = Math.min(end.getTime(), reservation.endAt.getTime());
          if (busyStart > cursor) available.push({ startAt: new Date(cursor), endAt: new Date(busyStart) });
          cursor = Math.max(cursor, busyEnd);
        }
        if (cursor < end.getTime()) available.push({ startAt: new Date(cursor), endAt: end });
      }
      const result = { roomId, day, active, available };
      try { await this.cache.set(key, JSON.stringify(result), 60_000); }
      catch (error) { logger.error('Falha ao gravar cache de disponibilidade', { errorType: error instanceof Error ? error.name : 'UnknownError' }); }
      return result;
    } catch (error) {
      if (!(error instanceof AppError)) logger.error('Falha inesperada no caso de uso', { operation: 'room.availability', errorType: error instanceof Error ? error.name : 'UnknownError' });
      throw error;
    }
  }
  private validateInput(roomId: string, day: string): void {
    const error = new BadRequestError('Sala ou dia inválido');
    validateIsUUID(roomId, error);
    validateIsString(day, error);
    validateMatchesRegex(day, /^\d{4}-\d{2}-\d{2}$/, error);
    const date = new Date(`${day}T00:00:00.000Z`);
    validateIsDate(date, error);
    if (date.toISOString().slice(0, 10) !== day) throw error;
  }
}
