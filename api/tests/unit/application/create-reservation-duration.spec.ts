import { makeCacheMock, makeReservationRepositoryMock } from '../../utils/factories';
import { CreateReservationUsecase } from '../../../src/application/reservation/create-reservation';
import { BadRequestError } from '../../../src/shared/errors';

function makeSut() {
  const repository = makeReservationRepositoryMock();
  repository.countFutureActive.mockResolvedValue(0);
  repository.roomIsActive.mockResolvedValue(true);
  repository.hasConflict.mockResolvedValue(false);
  repository.withUserLock.mockImplementation(async (_userId, operation) => operation(repository));
  return { sut: new CreateReservationUsecase(repository, makeCacheMock()), repository };
}

describe('duração da reserva', () => {
  beforeEach(() => { jest.useFakeTimers().setSystemTime(new Date('2029-01-01T00:00:00Z')); });
  afterEach(() => { jest.useRealTimers(); });
  const startAt = new Date('2030-01-01T12:00:00Z');
  const inputFor = (duration: number) => ({ roomId: 'room', userId: 'user', startAt, endAt: new Date(startAt.getTime() + duration) });

  it.each([30 * 60 * 1000, 4 * 60 * 60 * 1000])('aceita duração de %i milissegundos', async (duration) => {
    const { sut, repository } = makeSut();
    const input = inputFor(duration);
    await sut.execute(input);
    expect(repository.create).toHaveBeenCalledWith(input);
  });
  it.each([30 * 60 * 1000 - 1, 4 * 60 * 60 * 1000 + 1])('rejeita duração de %i milissegundos antes de consultar', async (duration) => {
    const { sut, repository } = makeSut();
    await expect(sut.execute(inputFor(duration))).rejects.toThrow(new BadRequestError('A reserva deve durar entre 30 minutos e 4 horas'));
    expect(repository.roomIsActive).not.toHaveBeenCalled();
    expect(repository.hasConflict).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });
});
