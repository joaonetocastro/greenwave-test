import { makeCacheMock } from '../../utils/factories';
import { CreateReservationUsecase } from '../../../src/application/reservation/create-reservation';
import { ReservationRepository } from '../../../src/application/ports/reservation-repository';
import { BadRequestError } from '../../../src/shared/errors';

function makeSut() {
  const repository: jest.Mocked<ReservationRepository> = {
    findById: jest.fn(), cancelIfEligible: jest.fn(), roomIsActive: jest.fn().mockResolvedValue(false),
    listActiveIntervals: jest.fn(), hasConflict: jest.fn(), countFutureActive: jest.fn(),
    create: jest.fn(), withUserLock: jest.fn(), list: jest.fn(),
  };
  return { sut: new CreateReservationUsecase(repository, makeCacheMock()), repository };
}

it('rejeita reserva em sala inativa sem consultar conflitos ou persistir', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2029-01-01T00:00:00Z'));
  try {
    const { sut, repository } = makeSut();
    const input = { roomId: 'room', userId: 'user', startAt: new Date('2030-01-01T15:00:00Z'), endAt: new Date('2030-01-01T16:00:00Z') };
    await expect(sut.execute(input)).rejects.toThrow(new BadRequestError('Sala inativa'));
    expect(repository.roomIsActive).toHaveBeenCalledWith(input.roomId);
    expect(repository.hasConflict).not.toHaveBeenCalled();
    expect(repository.withUserLock).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  } finally {
    jest.useRealTimers();
  }
});
