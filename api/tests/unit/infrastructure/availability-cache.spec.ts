import { RoomAvailabilityUsecase } from '../../../src/application/reservation/room-availability';
import { CreateReservationUsecase } from '../../../src/application/reservation/create-reservation';
import { CancelReservationUsecase } from '../../../src/application/reservation/cancel-reservation';
import { Reservation } from '../../../src/application/ports/reservation-repository';
import { makeCacheMock, makeReservationRepositoryMock } from '../../utils/factories';
import { UserRole } from '../../../src/domain/user';
import { logger } from '../../../src/shared/logger';

const roomId = '6e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8';
const day = '2030-01-01';
const reservation: Reservation = { id: '5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', roomId, userId: 'user', startAt: new Date('2030-01-01T15:00:00Z'), endAt: new Date('2030-01-01T16:00:00Z'), status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() };
function makeSut() {
  const cache = makeCacheMock();
  const repo = makeReservationRepositoryMock();
  repo.findById.mockResolvedValue(reservation);
  repo.cancelIfEligible.mockResolvedValue(true);
  repo.roomIsActive.mockResolvedValue(true);
  repo.listActiveIntervals.mockResolvedValue([]);
  repo.hasConflict.mockResolvedValue(false);
  repo.countFutureActive.mockResolvedValue(0);
  repo.create.mockResolvedValue(reservation);
  repo.withUserLock.mockImplementation(async (_id, fn) => fn(repo));
  return { cache, repo };
}
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

it('consulta, grava e reutiliza disponibilidade por sala e dia', async () => {
  const { cache, repo } = makeSut();
  const sut = new RoomAvailabilityUsecase(repo, cache);
  const expected = await sut.execute(roomId, day);
  expect(cache.set).toHaveBeenCalledWith(`availability:${roomId}:${day}`, JSON.stringify(expected), 60000);
  cache.get.mockResolvedValue(JSON.stringify(expected));
  await expect(sut.execute(roomId, day)).resolves.toEqual(expected);
  expect(repo.listActiveIntervals).toHaveBeenCalledTimes(1);
});

it('consulta a fonte quando o cache está indisponível', async () => {
  const { cache, repo } = makeSut();
  jest.spyOn(logger, 'error').mockReturnValue(logger);
  cache.get.mockRejectedValue(new Error('Redis indisponível'));
  await expect(new RoomAvailabilityUsecase(repo, cache).execute(roomId, day)).resolves.toMatchObject({ roomId, day });
  expect(repo.listActiveIntervals).toHaveBeenCalled();
});

it('invalida após criar reserva, e não invalida em caso de conflito', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2029-01-01T00:00:00Z'));
  const { cache, repo } = makeSut();
  const sut = new CreateReservationUsecase(repo, cache);
  await expect(sut.execute(reservation)).resolves.toEqual(reservation);
  expect(cache.delete).toHaveBeenCalledWith(`availability:${roomId}:${day}`);
  repo.hasConflict.mockResolvedValue(true);
  cache.delete.mockClear();
  await expect(sut.execute(reservation)).rejects.toThrow();
  expect(cache.delete).not.toHaveBeenCalled();
});

it('invalida após cancelamento bem-sucedido usando o dia de São Paulo', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2029-01-01T00:00:00Z'));
  const { cache, repo } = makeSut();
  repo.findById.mockResolvedValue({ ...reservation, startAt: new Date('2030-01-02T00:30:00Z') });
  const sut = new CancelReservationUsecase(repo, cache);
  await sut.execute({ sub: 'user', role: UserRole.COMMON_USER }, reservation.id);
  expect(cache.delete).toHaveBeenCalledWith(`availability:${roomId}:${day}`);
  cache.delete.mockClear();
  await expect(sut.execute({ sub: 'other', role: UserRole.COMMON_USER }, reservation.id)).rejects.toThrow();
  expect(cache.delete).not.toHaveBeenCalled();
});

it.each([true, false])('descarta cache com status diferente do atual (%s)', async (active) => {
  const { cache, repo } = makeSut();
  repo.roomIsActive.mockResolvedValue(active);
  cache.get.mockResolvedValue(JSON.stringify({ roomId, day, active: !active, available: [] }));
  const result = await new RoomAvailabilityUsecase(repo, cache).execute(roomId, day);
  expect(result.active).toBe(active);
  expect(result.available).toHaveLength(active ? 1 : 0);
});
