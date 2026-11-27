import { makeCacheMock } from '../../utils/factories';
import { CreateReservationUsecase } from '../../../src/application/reservation/create-reservation';
import { ReservationRepository } from '../../../src/application/ports/reservation-repository';
import { BadRequestError } from '../../../src/shared/errors';

function makeSut() {
  const repo: jest.Mocked<ReservationRepository> = { findById: jest.fn(), cancelIfEligible: jest.fn(), countFutureActive: jest.fn().mockResolvedValue(0), withUserLock: jest.fn(), roomIsActive: jest.fn().mockResolvedValue(true), hasConflict: jest.fn().mockResolvedValue(false), create: jest.fn(), list: jest.fn(), listActiveIntervals: jest.fn() };
  repo.withUserLock.mockImplementation(async (_userId, operation) => operation(repo));
  return { sut: new CreateReservationUsecase(repo, makeCacheMock()), repo };
}

describe('horário de início da reserva', () => {
  beforeEach(() => { jest.useFakeTimers().setSystemTime(new Date('2030-01-01T15:00:00Z')); });
  afterEach(() => { jest.useRealTimers(); });

  it('rejeita início no passado mesmo quando o fim é futuro', async () => {
    const { sut, repo } = makeSut();
    const input = { roomId: 'room', userId: 'user', startAt: new Date('2030-01-01T14:59:59.999Z'), endAt: new Date('2030-01-01T16:00:00Z') };
    await expect(sut.execute(input)).rejects.toThrow(new BadRequestError('Não é possível reservar horário no passado'));
    expect(repo.roomIsActive).not.toHaveBeenCalled();
    expect(repo.hasConflict).not.toHaveBeenCalled();
    expect(repo.create).not.toHaveBeenCalled();
  });

  it.each(['2030-01-01T15:00:00.000Z', '2030-01-01T15:00:00.001Z'])('aceita início em %s', async (startAt) => {
    const { sut, repo } = makeSut();
    const input = { roomId: 'room', userId: 'user', startAt: new Date(startAt), endAt: new Date('2030-01-01T16:00:00Z') };
    await sut.execute(input);
    expect(repo.create).toHaveBeenCalledWith(input);
  });
});
