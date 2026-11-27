import { makeCacheMock } from '../../utils/factories';
import { CreateReservationUsecase } from '../../../src/application/reservation/create-reservation';
import { ReservationRepository } from '../../../src/application/ports/reservation-repository';
import { BadRequestError } from '../../../src/shared/errors';

function makeSut() {
  const repo: jest.Mocked<ReservationRepository> = { findById: jest.fn(), cancelIfEligible: jest.fn(), countFutureActive: jest.fn().mockResolvedValue(0), withUserLock: jest.fn(), roomIsActive: jest.fn().mockResolvedValue(true), hasConflict: jest.fn().mockResolvedValue(false), create: jest.fn(), list: jest.fn(), listActiveIntervals: jest.fn() };
  repo.withUserLock.mockImplementation(async (_userId, operation) => operation(repo));
  return { sut: new CreateReservationUsecase(repo, makeCacheMock()), repo };
}
const reservation = (startAt: string, endAt: string) => ({ roomId: 'room', userId: 'user', startAt: new Date(startAt), endAt: new Date(endAt) });

describe('janela diária de reservas', () => {
  beforeEach(() => { jest.useFakeTimers().setSystemTime(new Date('2017-01-01T00:00:00Z')); });
  afterEach(() => { jest.useRealTimers(); });
  it.each([
    ['2030-01-01T07:00:00-03:00', '2030-01-01T11:00:00-03:00'],
    ['2030-01-01T19:00:00Z', '2030-01-01T23:00:00Z'],
    ['2018-12-01T18:00:00Z', '2018-12-01T22:00:00Z'],
    ['2030-01-01T11:00:00-02:00', '2030-01-01T12:00:00-02:00'],
  ])('aceita %s até %s', async (start, end) => {
    const { sut, repo } = makeSut();
    const input = reservation(start, end);
    await sut.execute(input);
    expect(repo.create).toHaveBeenCalledWith(input);
  });
  it.each([
    ['2030-01-01T06:59:59.999-03:00', '2030-01-01T08:00:00-03:00'],
    ['2030-01-01T19:00:00-03:00', '2030-01-01T20:00:00.001-03:00'],
    ['2030-01-01T20:00:00-03:00', '2030-01-02T07:00:00-03:00'],
    ['2030-01-01T08:00:00-03:00', '2030-01-02T08:00:00-03:00'],
    ['2018-12-01T08:59:59Z', '2018-12-01T10:00:00Z'],
    ['2030-01-01T08:00:00-03:00', '2030-01-01T08:00:00-03:00'],
  ])('rejeita %s até %s sem consultar ou gravar', async (start, end) => {
    const { sut, repo } = makeSut();
    await expect(sut.execute(reservation(start, end))).rejects.toBeInstanceOf(BadRequestError);
    expect(repo.roomIsActive).not.toHaveBeenCalled();
    expect(repo.create).not.toHaveBeenCalled();
  });
});
