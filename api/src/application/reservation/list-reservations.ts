import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { validateIsDate, validateIsDateGreaterThan } from '../../shared/validators';
import { ReservationFilters, ReservationRepository } from '../ports/reservation-repository';
import { TokenPayload } from '../ports/token-service';
import { UserRole } from '../../domain/user';
import { BadRequestError, ForbiddenError } from '../../shared/errors';

export class ListReservationsUsecase {
  constructor(private readonly repository: ReservationRepository) {}
  async execute(actor: TokenPayload, filters: ReservationFilters) {
    try {
      this.validateInput(filters);
      if (actor.role !== UserRole.ADMIN && filters.userId !== undefined && filters.userId !== actor.sub) {
        throw new ForbiddenError('Não é permitido listar reservas de outro usuário');
      }
      const effective = { ...filters, userId: actor.role === UserRole.ADMIN ? filters.userId : actor.sub };
      const result = await this.repository.list(effective);
      return { ...result, limit: filters.limit, offset: filters.offset };
    } catch (error) {
      if (!(error instanceof AppError)) logger.error('Falha inesperada no caso de uso', { operation: 'list.reservations', errorType: error instanceof Error ? error.name : 'UnknownError' });
      throw error;
    }
  }

  private validateInput(filters: ReservationFilters): void {
    if (!Number.isInteger(filters.limit) || filters.limit < 1 || filters.limit > 100 || !Number.isInteger(filters.offset) || filters.offset < 0 || filters.offset > 2147483647) throw new BadRequestError('Paginação inválida');
    const error = new BadRequestError('Intervalo de datas inválido');
    if (filters.startAt !== undefined) validateIsDate(filters.startAt, error);
    if (filters.endAt !== undefined) validateIsDate(filters.endAt, error);
    if (filters.startAt !== undefined && filters.endAt !== undefined) validateIsDateGreaterThan(filters.endAt, filters.startAt, error);
  }
}
