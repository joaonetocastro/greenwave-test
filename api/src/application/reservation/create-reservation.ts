import { availabilityKey } from '../cache-keys';
import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { Cache } from '../ports/cache';
import { reservationDay, isWithinBusinessHours } from './business-hours';
import { validateIsDate, validateIsDateGreaterThan } from '../../shared/validators';
import { ReservationInput, ReservationRepository } from '../ports/reservation-repository';
import { BadRequestError, ConflictError, NotFoundError } from '../../shared/errors';

export class CreateReservationUsecase {
  constructor(private readonly repository: ReservationRepository, private readonly cache: Cache) {}
  async execute(input: ReservationInput) {
    try {
      this.validateInput(input);
      const active = await this.repository.roomIsActive(input.roomId);
      if (active === null) throw new NotFoundError('Sala não encontrada');
      if (!active) {
        throw new BadRequestError('Não é possível criar a reserva: a sala está inativa');
      }
      if (await this.repository.hasConflict(input)) {
        throw new ConflictError('Horário já reservado para esta sala');
      }
      const reservation = await this.repository.withUserLock(input.userId, async (repository) => {
        const count = await repository.countFutureActive(input.userId, new Date());
        if (count >= 3) {
          throw new ConflictError('Limite de 3 reservas futuras ativas atingido');
        }
        return repository.create(input);
      });
      try { await this.cache.delete(availabilityKey(input.roomId, reservationDay(input.startAt))); }
      catch (error) { logger.error('Falha ao invalidar cache de disponibilidade', { roomId: input.roomId, errorType: error instanceof Error ? error.name : 'UnknownError' }); }
      return reservation;
    } catch (error) {
      if (!(error instanceof AppError)) logger.error('Falha inesperada no caso de uso', { operation: 'create.reservation', errorType: error instanceof Error ? error.name : 'UnknownError' });
      throw error;
    }
  }

  private validateInput(input: ReservationInput): void {
    const error = new BadRequestError('Intervalo de horários inválido');
    if (input.startAt.getTime() < Date.now()) throw new BadRequestError('Não é possível reservar horário no passado');
    validateIsDate(input.startAt, error);
    validateIsDate(input.endAt, error);
    validateIsDateGreaterThan(input.endAt, input.startAt, error);
    if (!isWithinBusinessHours(input.startAt, input.endAt)) throw new BadRequestError('A reserva deve ocorrer no mesmo dia, entre 07:00 e 20:00 no horário de Brasília');
    const duration = input.endAt.getTime() - input.startAt.getTime();
    const minDuration = 30 * 60 * 1000;
    const maxDuration = 4 * 60 * 60 * 1000;
    if (duration < minDuration || duration > maxDuration) throw new BadRequestError('A reserva deve durar entre 30 minutos e 4 horas');
  }
}
