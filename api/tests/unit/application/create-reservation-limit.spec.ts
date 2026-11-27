import { makeCacheMock } from '../../utils/factories';
import { CreateReservationUsecase } from '../../../src/application/reservation/create-reservation';
import { ReservationRepository } from '../../../src/application/ports/reservation-repository';
import { ConflictError } from '../../../src/shared/errors';

function makeSut() {
  const locked: jest.Mocked<ReservationRepository> = { findById: jest.fn(), cancelIfEligible: jest.fn(), countFutureActive: jest.fn(), create: jest.fn(), roomIsActive: jest.fn(), hasConflict: jest.fn(), listActiveIntervals: jest.fn(), list: jest.fn(), withUserLock: jest.fn() };
  const repository: jest.Mocked<ReservationRepository> = { findById: jest.fn(), cancelIfEligible: jest.fn(), roomIsActive: jest.fn().mockResolvedValue(true), hasConflict: jest.fn().mockResolvedValue(false), listActiveIntervals: jest.fn(), list: jest.fn(), withUserLock: jest.fn(), countFutureActive: jest.fn(), create: jest.fn() };
  repository.withUserLock.mockImplementation(async (_userId, operation) => operation(locked));
  return { sut: new CreateReservationUsecase(repository, makeCacheMock()), repository, locked };
}
const input = { roomId: 'room', userId: 'user', startAt: new Date('2030-01-01T15:00:00Z'), endAt: new Date('2030-01-01T16:00:00Z') };
describe('limite de reservas futuras', () => {
  beforeEach(() => { jest.useFakeTimers().setSystemTime(new Date('2029-01-01T00:00:00Z')); });
  afterEach(() => { jest.useRealTimers(); });
  it('permite criar a terceira reserva', async () => {
    const { sut, repository, locked } = makeSut();
    locked.countFutureActive.mockResolvedValue(2);
    await sut.execute(input);
    expect(repository.withUserLock).toHaveBeenCalledWith(input.userId, expect.any(Function));
    expect(locked.countFutureActive).toHaveBeenCalledWith(input.userId, new Date());
    expect(locked.create).toHaveBeenCalledWith(input);
  });
  it.each([3, 4])('rejeita a criação com %i reservas ativas futuras', async (count) => {
    const { sut, locked } = makeSut();
    locked.countFutureActive.mockResolvedValue(count);
    await expect(sut.execute(input)).rejects.toBeInstanceOf(ConflictError);
    expect(locked.create).not.toHaveBeenCalled();
  });
});
