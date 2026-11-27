import { makeCacheMock } from '../../utils/factories';
import { buildApp } from '../../../src/infrastructure/http/app';
import { authenticate } from '../../../src/infrastructure/http/middlewares/authenticate';
import { JwtTokenService } from '../../../src/infrastructure/cryptography/jwt-token-service';
import { UserRole } from '../../../src/domain/user';
import { CancelReservationUsecase } from '../../../src/application/reservation/cancel-reservation';
import { CreateReservationUsecase } from '../../../src/application/reservation/create-reservation';
import { ListReservationsUsecase } from '../../../src/application/reservation/list-reservations';
import { ReservationRepository } from '../../../src/application/ports/reservation-repository';
import { makeHttpDependencies } from '../../utils/factories';

const userId = '5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8';
const roomId = '6e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8';
const input = { roomId, userId, startAt: new Date('2030-01-01T10:00:00Z'), endAt: new Date('2030-01-01T11:00:00Z') };
function makeSut() {
  const repo: jest.Mocked<ReservationRepository> = { findById: jest.fn(), cancelIfEligible: jest.fn(), countFutureActive: jest.fn().mockResolvedValue(0), withUserLock: jest.fn(), listActiveIntervals: jest.fn(), roomIsActive: jest.fn().mockResolvedValue(true), hasConflict: jest.fn().mockResolvedValue(false), create: jest.fn(), list: jest.fn().mockResolvedValue({ reservations: [], total: 0 }) };
  repo.withUserLock.mockImplementation(async (_userId, operation) => operation(repo));
  const tokens = new JwtTokenService('secret-test');
  const app = buildApp({ ...makeHttpDependencies(), cancelReservation: new CancelReservationUsecase(repo, makeCacheMock()), createReservation: new CreateReservationUsecase(repo, makeCacheMock()), listReservations: new ListReservationsUsecase(repo), auth: authenticate(tokens) });
  const token = (role: UserRole) => `Bearer ${tokens.encode({ sub: userId, role })}`;
  return { app, repo, token };
}
describe('reservas', () => {
  it('cancela com autenticação e valida o identificador', async () => {
    const { app, repo, token } = makeSut();
    repo.findById.mockResolvedValue({ ...input, id: roomId, status: 'ACTIVE', createdAt: input.startAt, updatedAt: input.startAt });
    repo.cancelIfEligible.mockResolvedValue(true);
    const url = `/reservations/${roomId}/cancel`;
    expect((await app.inject({ method: 'PATCH', url })).statusCode).toBe(401);
    const headers = { authorization: token(UserRole.COMMON_USER) };
    expect((await app.inject({ method: 'PATCH', url: '/reservations/invalido/cancel', headers })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PATCH', url, headers })).statusCode).toBe(204);
    expect(repo.cancelIfEligible).toHaveBeenCalledTimes(1);
    await app.close();
  });
  it('permite filtros ao usuário e limita resultados às próprias reservas', async () => {
    const { app, repo, token } = makeSut();
    const headers = { authorization: token(UserRole.COMMON_USER) };
    expect((await app.inject({ method: 'GET', url: '/reservations', headers })).statusCode).toBe(200);
    expect(repo.list).toHaveBeenCalledWith(expect.objectContaining({ userId, limit: 10, offset: 0 }));
    const url = `/reservations?roomId=${roomId}&userId=${userId}&startAt=2030-01-01T10%3A00%3A00Z&endAt=2030-01-01T11%3A00%3A00Z`;
    expect((await app.inject({ method: 'GET', url, headers })).statusCode).toBe(200);
    expect(repo.list).toHaveBeenLastCalledWith(expect.objectContaining(input));
    repo.list.mockClear();
    const otherUser = await app.inject({ method: 'GET', url: `/reservations?userId=${roomId}`, headers });
    expect(otherUser.statusCode).toBe(403);
    expect(repo.list).not.toHaveBeenCalled();
    expect((await app.inject({ method: 'GET', url: '/reservations' })).statusCode).toBe(401);
    await app.close();
  });
  it('inclui todos os dados da sala na listagem', async () => {
    const { app, repo, token } = makeSut();
    const room = { id: roomId, name: 'Sala', capacity: 10, location: 'Andar 1', active: true, createdAt: input.startAt, updatedAt: input.endAt };
    repo.list.mockResolvedValue({ reservations: [{ ...input, id: roomId, status: 'ACTIVE', createdAt: input.startAt, updatedAt: input.endAt, room }], total: 1 });
    const response = await app.inject({ method: 'GET', url: '/reservations', headers: { authorization: token(UserRole.COMMON_USER) } });
    expect(response.statusCode).toBe(200);
    expect(response.json().reservations[0].room).toEqual({ ...room, createdAt: room.createdAt.toISOString(), updatedAt: room.updatedAt.toISOString() });
    await app.close();
  });
  it('permite filtros ao administrador e valida o intervalo', async () => {
    const { app, repo, token } = makeSut();
    const headers = { authorization: token(UserRole.ADMIN) };
    const url = `/reservations?roomId=${roomId}&userId=${userId}&startAt=2030-01-01T10%3A00%3A00Z&endAt=2030-01-01T11%3A00%3A00Z`;
    expect((await app.inject({ method: 'GET', url, headers })).statusCode).toBe(200);
    expect(repo.list).toHaveBeenCalledWith(expect.objectContaining(input));
    expect((await app.inject({ method: 'GET', url: '/reservations?startAt=2030-01-02T00%3A00%3A00Z&endAt=2030-01-01T00%3A00%3A00Z', headers })).statusCode).toBe(400);
    await app.close();
  });
  it('verifica conflito antes da criação e responde 409', async () => {
    const { app, repo, token } = makeSut();
    repo.hasConflict.mockResolvedValue(true);
    const response = await app.inject({ method: 'POST', url: '/reservations', headers: { authorization: token(UserRole.COMMON_USER) }, payload: { roomId, startAt: input.startAt.toISOString(), endAt: input.endAt.toISOString() } });
    expect(response.statusCode).toBe(409);
    expect(repo.create).not.toHaveBeenCalled();
    await app.close();
  });
  it('retorna 400 para início no passado', async () => {
    const { app, repo, token } = makeSut();
    const response = await app.inject({ method: 'POST', url: '/reservations', headers: { authorization: token(UserRole.COMMON_USER) }, payload: { roomId, startAt: '2000-01-01T10:00:00-02:00', endAt: '2000-01-01T11:00:00-02:00' } });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ message: 'Não é possível reservar horário no passado' });
    expect(repo.create).not.toHaveBeenCalled();
    await app.close();
  });
  it('retorna 400 para reserva fora da janela de Brasília', async () => {
    const { app, repo, token } = makeSut();
    const response = await app.inject({ method: 'POST', url: '/reservations', headers: { authorization: token(UserRole.COMMON_USER) }, payload: { roomId, startAt: '2030-01-01T09:59:59Z', endAt: '2030-01-01T11:00:00Z' } });
    expect(response.statusCode).toBe(400);
    expect(repo.create).not.toHaveBeenCalled();
    await app.close();
  });
  it('retorna 409 quando o usuário atinge o limite de reservas futuras', async () => {
    const { app, repo, token } = makeSut();
    repo.countFutureActive.mockResolvedValue(3);
    const response = await app.inject({ method: 'POST', url: '/reservations', headers: { authorization: token(UserRole.COMMON_USER) }, payload: { roomId, startAt: input.startAt.toISOString(), endAt: input.endAt.toISOString() } });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ message: 'Limite de 3 reservas futuras ativas atingido' });
    expect(repo.create).not.toHaveBeenCalled();
    await app.close();
  });
  it('cria reserva em sala ativa', async () => {
    const { app, repo, token } = makeSut();
    repo.create.mockResolvedValue({ ...input, id: roomId, status: 'ACTIVE', createdAt: input.startAt, updatedAt: input.startAt });
    const response = await app.inject({ method: 'POST', url: '/reservations', headers: { authorization: token(UserRole.COMMON_USER) }, payload: { roomId, startAt: input.startAt.toISOString(), endAt: input.endAt.toISOString() } });
    expect(response.statusCode).toBe(201);
    expect(repo.create).toHaveBeenCalledWith(input);
    await app.close();
  });
});
