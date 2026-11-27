import { makeCacheMock } from '../../utils/factories';
import { RoomAvailabilityUsecase } from '../../../src/application/reservation/room-availability';
import { ReservationRepository } from '../../../src/application/ports/reservation-repository';
import { BadRequestError } from '../../../src/shared/errors';

function makeSut() {
  const repository: jest.Mocked<ReservationRepository> = { findById: jest.fn(), cancelIfEligible: jest.fn(), countFutureActive: jest.fn().mockResolvedValue(0), withUserLock: jest.fn(), roomIsActive: jest.fn(), listActiveIntervals: jest.fn(), hasConflict: jest.fn(), create: jest.fn(), list: jest.fn() };
  repository.withUserLock.mockImplementation(async (_userId, operation) => operation(repository));
  return { repository, sut: new RoomAvailabilityUsecase(repository, makeCacheMock()) };
}

describe('validação do dia de disponibilidade', () => {
  it.each([undefined, null, 123, '', '01/01/2030', '2030-1-01', '2030-02-30'])('rejeita dia inválido %p antes de consultar a sala', async (day) => {
    const { repository, sut } = makeSut();
    await expect(sut.execute('6e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', day as never)).rejects.toBeInstanceOf(BadRequestError);
    expect(repository.roomIsActive).not.toHaveBeenCalled();
  });
});
