import { makeCacheMock, makeReservationRepositoryMock } from '../../utils/factories';
import { RoomAvailabilityUsecase } from '../../../src/application/reservation/room-availability';
import { BadRequestError } from '../../../src/shared/errors';

function makeSut() {
  const repository = makeReservationRepositoryMock();
  repository.countFutureActive.mockResolvedValue(0);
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
