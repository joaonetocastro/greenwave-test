import { makeCacheMock } from '../../utils/factories';
import { buildApp } from '../../../src/infrastructure/http/app';
import { authenticate } from '../../../src/infrastructure/http/middlewares/authenticate';
import { JwtTokenService } from '../../../src/infrastructure/cryptography/jwt-token-service';
import { UserRole } from '../../../src/domain/user';
import { RoomAvailabilityUsecase } from '../../../src/application/reservation/room-availability';
import { ReservationRepository } from '../../../src/application/ports/reservation-repository';
import { PrismaReservationRepository } from '../../../src/infrastructure/repositories/prisma-reservation-repository';
import { PrismaClient } from '@prisma/client';
import { makeHttpDependencies } from '../../utils/factories';

const roomId = '6e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8';
const date = (value: string) => new Date(value);
function makeSut() {
  const repo: jest.Mocked<ReservationRepository> = { findById: jest.fn(), cancelIfEligible: jest.fn(), countFutureActive: jest.fn().mockResolvedValue(0), withUserLock: jest.fn(), roomIsActive: jest.fn().mockResolvedValue(true), listActiveIntervals: jest.fn().mockResolvedValue([]), hasConflict: jest.fn(), create: jest.fn(), list: jest.fn() };
  repo.withUserLock.mockImplementation(async (_userId, operation) => operation(repo));
  const tokens = new JwtTokenService('secret-test');
  const app = buildApp({ ...makeHttpDependencies(), roomAvailability: new RoomAvailabilityUsecase(repo, makeCacheMock()), auth: authenticate(tokens) });
  const headers = { authorization: `Bearer ${tokens.encode({ sub: roomId, role: UserRole.COMMON_USER })}` };
  return { app, repo, headers };
}
describe('disponibilidade da sala', () => {
  it('retorna intervalos livres recortados ao dia, inclusive entre reservas consecutivas', async () => {
    const { app, repo, headers } = makeSut();
    repo.listActiveIntervals.mockResolvedValue([
      { startAt: date('2030-01-01T09:00:00Z'), endAt: date('2030-01-01T11:00:00Z') },
      { startAt: date('2030-01-01T15:00:00Z'), endAt: date('2030-01-01T16:00:00Z') },
      { startAt: date('2030-01-01T16:00:00Z'), endAt: date('2030-01-02T01:00:00Z') },
    ]);
    const response = await app.inject({ method: 'GET', url: `/rooms/${roomId}/availability?day=2030-01-01`, headers });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ roomId, day: '2030-01-01', active: true, available: [{ startAt: '2030-01-01T11:00:00.000Z', endAt: '2030-01-01T15:00:00.000Z' }] });
    expect(repo.listActiveIntervals).toHaveBeenCalledWith(roomId, date('2030-01-01T10:00:00Z'), date('2030-01-01T23:00:00Z'));
    await app.close();
  });
  it('trata dia livre, sala inativa, inexistente, entrada inválida e autenticação', async () => {
    const { app, repo, headers } = makeSut();
    const url = `/rooms/${roomId}/availability?day=2030-01-01`;
    expect((await app.inject({ method: 'GET', url, headers })).json().available).toEqual([{ startAt: '2030-01-01T10:00:00.000Z', endAt: '2030-01-01T23:00:00.000Z' }]);
    repo.roomIsActive.mockResolvedValueOnce(false);
    expect((await app.inject({ method: 'GET', url, headers })).json()).toEqual({ roomId, day: '2030-01-01', active: false, available: [] });
    repo.roomIsActive.mockResolvedValueOnce(null);
    expect((await app.inject({ method: 'GET', url, headers })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: `/rooms/${roomId}/availability?day=2030-02-30`, headers })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url, headers: {} })).statusCode).toBe(401);
    await app.close();
  });
  it('considera o horário de verão histórico na disponibilidade', async () => {
    const { app, headers } = makeSut();
    const response = await app.inject({ method: 'GET', url: `/rooms/${roomId}/availability?day=2018-12-01`, headers });
    expect(response.json().available).toEqual([{ startAt: '2018-12-01T09:00:00.000Z', endAt: '2018-12-01T22:00:00.000Z' }]);
    await app.close();
  });
  it('consulta apenas reservas ativas que interceptam o dia', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const repo = new PrismaReservationRepository({ reservation: { findMany } } as unknown as PrismaClient);
    const start = date('2030-01-01T00:00:00Z');
    const end = date('2030-01-02T00:00:00Z');
    await repo.listActiveIntervals(roomId, start, end);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { roomId, status: 'ACTIVE', startAt: { lt: end }, endAt: { gt: start } }, select: { startAt: true, endAt: true } }));
  });
});
