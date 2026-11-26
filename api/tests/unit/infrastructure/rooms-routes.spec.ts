import { buildApp } from '../../../src/infrastructure/http/app';
import { CreateRoomUsecase } from '../../../src/application/room/create-room';
import { UpdateRoomUsecase } from '../../../src/application/room/update-room';
import { ListRoomsUsecase } from '../../../src/application/room/list-rooms';
import { authenticate } from '../../../src/infrastructure/http/middlewares/authenticate';
import { JwtTokenService } from '../../../src/infrastructure/cryptography/jwt-token-service';
import { UserRole } from '../../../src/domain/user';
import { makeHttpDependencies, makeRoomRepositoryMock } from '../../utils/factories';

const id = '5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8';
const room = { id, name: 'Sala', capacity: 10, location: 'Andar 1', active: true };
function makeSut() {
  const repository = makeRoomRepositoryMock();
  const tokens = new JwtTokenService('secret-test');
  const app = buildApp({ ...makeHttpDependencies(), createRoom: new CreateRoomUsecase(repository), updateRoom: new UpdateRoomUsecase(repository), listRooms: new ListRoomsUsecase(repository), auth: authenticate(tokens) });
  const admin = `Bearer ${tokens.encode({ sub: 'admin', role: UserRole.ADMIN })}`;
  const user = `Bearer ${tokens.encode({ sub: 'user', role: UserRole.COMMON_USER })}`;
  return { app, repository, admin, user };
}

describe('rotas de salas', () => {
  it('exige token válido para listar', async () => {
    const { app } = makeSut();
    for (const authorization of [undefined, 'Basic abc', 'Bearer invalido']) {
      const response = await app.inject({ method: 'GET', url: '/rooms', headers: authorization ? { authorization } : {} });
      expect(response.statusCode).toBe(401);
    }
    await app.close();
  });
  it('permite ao usuário listar com paginação', async () => {
    const { app, repository, user } = makeSut();
    repository.list.mockResolvedValue({ rooms: [room], total: 1 });
    const response = await app.inject({ method: 'GET', url: '/rooms?limit=5&offset=10', headers: { authorization: user } });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ rooms: [room], total: 1, limit: 5, offset: 10 });
    expect(repository.list).toHaveBeenCalledWith(5, 10);
    await app.close();
  });
  it('nega alterações ao usuário comum', async () => {
    const { app, repository, user } = makeSut();
    for (const request of [
      { method: 'POST' as const, url: '/rooms', payload: { name: 'Sala', capacity: 10, location: 'Andar 1' } },
      { method: 'PATCH' as const, url: `/rooms/${id}`, payload: { name: 'Nova' } },
    ]) {
      const response = await app.inject({ ...request, headers: { authorization: user } });
      expect(response.statusCode).toBe(403);
    }
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
    await app.close();
  });
  it('permite ao admin criar, editar e desativar', async () => {
    const { app, repository, admin } = makeSut();
    repository.create.mockResolvedValue(room);
    repository.update.mockResolvedValue(room);
    const headers = { authorization: admin };
    expect((await app.inject({ method: 'POST', url: '/rooms', headers, payload: { name: 'Sala', capacity: 10, location: 'Andar 1' } })).statusCode).toBe(201);
    expect((await app.inject({ method: 'PATCH', url: `/rooms/${id}`, headers, payload: { name: 'Nova', active: false } })).statusCode).toBe(200);
    expect(repository.update).toHaveBeenCalledWith(id, { name: 'Nova', active: false });
    await app.close();
  });
  it('valida dados e informa sala inexistente', async () => {
    const { app, repository, admin } = makeSut();
    const headers = { authorization: admin };
    expect((await app.inject({ method: 'POST', url: '/rooms', headers, payload: { name: '', capacity: 0, location: '' } })).statusCode).toBe(400);
    repository.update.mockResolvedValue(null);
    expect((await app.inject({ method: 'PATCH', url: `/rooms/${id}`, headers, payload: { name: 'Nova' } })).statusCode).toBe(404);
    await app.close();
  });
});
