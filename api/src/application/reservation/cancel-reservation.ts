import { logger } from '../../shared/logger';
import { AppError } from '../../shared/errors';
import { ReservationRepository } from '../ports/reservation-repository';
import { TokenPayload } from '../ports/token-service';
import { UserRole } from '../../domain/user';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors';
import { validateIsUUID } from '../../shared/validators';

export class CancelReservationUsecase {
  constructor(private readonly repository: ReservationRepository) {}
  async execute(actor: TokenPayload, id: string): Promise<void> {
    try {
      this.validateInput(id);
      const reservation = await this.repository.findById(id);
      if (!reservation) throw new NotFoundError('Reserva não encontrada');
      if (actor.role !== UserRole.ADMIN && reservation.userId !== actor.sub) throw new ForbiddenError('Não é permitido cancelar reservas de outro usuário');
      if (reservation.status !== 'ACTIVE') throw new ConflictError('Reserva já cancelada');
      const earliestStart = new Date(Date.now() + 60 * 60 * 1000);
      if (reservation.startAt < earliestStart) {
        throw new ConflictError('A reserva só pode ser cancelada com pelo menos 1 hora de antecedência');
      }
      if (!await this.repository.cancelIfEligible(id, earliestStart)) throw new ConflictError('Não foi possível cancelar a reserva');
    } catch (error) {
      if (!(error instanceof AppError)) logger.error('Falha inesperada no caso de uso', { operation: 'cancel.reservation', errorType: error instanceof Error ? error.name : 'UnknownError' });
      throw error;
    }
  }
  private validateInput(id: string): void { validateIsUUID(id, new BadRequestError('Identificador da reserva inválido')); }
}
