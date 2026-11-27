import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { businessHour } from './business-hours';
import { ReservationRepository } from '../ports/reservation-repository';
import { BadRequestError, NotFoundError } from '../../shared/errors';
import { validateIsDate, validateIsString, validateIsUUID, validateMatchesRegex } from '../../shared/validators';

export class RoomAvailabilityUsecase {
  constructor(private readonly repository: ReservationRepository) {}
  async execute(roomId: string, day: string) {
    try {
      this.validateInput(roomId, day);
      const start = businessHour(day, 7);
      const end = businessHour(day, 20);
      const active = await this.repository.roomIsActive(roomId);
      if (active === null) throw new NotFoundError('Sala não encontrada');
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
      return { roomId, day, active, available };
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
