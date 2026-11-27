import { isWithinBusinessHours } from './business-hours';
import { validateIsDate, validateIsDateGreaterThan } from '../../shared/validators';
import { ReservationInput, ReservationRepository } from '../ports/reservation-repository';
import { BadRequestError, ConflictError, NotFoundError } from '../../shared/errors';

export class CreateReservationUsecase {
  constructor(private readonly repository: ReservationRepository) {}
  async execute(input: ReservationInput) {
    this.validateInput(input);
    const active = await this.repository.roomIsActive(input.roomId);
    if (active === null) throw new NotFoundError('Sala não encontrada');
    if (!active) throw new BadRequestError('Sala inativa');
    if (await this.repository.hasConflict(input)) throw new ConflictError('Horário já reservado para esta sala');
    return this.repository.create(input);
  }

  private validateInput(input: ReservationInput): void {
    const error = new BadRequestError('Intervalo de horários inválido');
    if (input.startAt.getTime() < Date.now()) throw new BadRequestError('Não é possível reservar horário no passado');
    validateIsDate(input.startAt, error);
    validateIsDate(input.endAt, error);
    validateIsDateGreaterThan(input.endAt, input.startAt, error);
    if (!isWithinBusinessHours(input.startAt, input.endAt)) throw new BadRequestError('A reserva deve ocorrer no mesmo dia, entre 07:00 e 20:00 no horário de Brasília');
  }
}
