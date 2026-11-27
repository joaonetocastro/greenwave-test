import { CreateUserUsecase } from '../../../src/application/user/create-user';
import { LoginUserUseCase } from '../../../src/application/user/login-user';
import { CreateRoomUsecase } from '../../../src/application/room/create-room';
import { UpdateRoomUsecase } from '../../../src/application/room/update-room';
import { ListRoomsUsecase } from '../../../src/application/room/list-rooms';
import { BadRequestError } from '../../../src/shared/errors';
import { makePasswordCryptMock, makeRoomRepositoryMock, makeTokenServiceMock, makeUserRepositoryMock } from '../../utils/factories';

const id = '5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8';

function makeSut() {
  const users = makeUserRepositoryMock();
  const rooms = makeRoomRepositoryMock();
  const crypt = makePasswordCryptMock();
  const tokens = makeTokenServiceMock();
  return {
    users, rooms, crypt, tokens,
    createUser: new CreateUserUsecase(users, crypt),
    login: new LoginUserUseCase(users, crypt, tokens),
    createRoom: new CreateRoomUsecase(rooms),
    updateRoom: new UpdateRoomUsecase(rooms),
    listRooms: new ListRoomsUsecase(rooms),
  };
}

describe('validação de entradas na aplicação', () => {
  it('rejeita cadastro inválido antes de acessar dependências', async () => {
    const { createUser, users, crypt } = makeSut();
    await expect(createUser.execute({ username: '', password: 'senha' })).rejects.toBeInstanceOf(BadRequestError);
    expect(users.findUserByUsername).not.toHaveBeenCalled();
    expect(crypt.hash).not.toHaveBeenCalled();
  });
  it('rejeita login inválido antes de acessar o repositório', async () => {
    const { login, users } = makeSut();
    await expect(login.execute({ username: 'ana', password: '' })).rejects.toBeInstanceOf(BadRequestError);
    expect(users.findCredentialsByUsername).not.toHaveBeenCalled();
  });
  it('rejeita sala inválida antes de persistir', async () => {
    const { createRoom, rooms } = makeSut();
    await expect(createRoom.execute({ name: '  ', capacity: 0, location: 'andar' })).rejects.toBeInstanceOf(BadRequestError);
    expect(rooms.create).not.toHaveBeenCalled();
  });
  it('rejeita identificador inválido e atualização vazia', async () => {
    const { updateRoom, rooms } = makeSut();
    await expect(updateRoom.execute('inválido', { name: 'Sala' })).rejects.toBeInstanceOf(BadRequestError);
    await expect(updateRoom.execute(id, {})).rejects.toBeInstanceOf(BadRequestError);
    expect(rooms.update).not.toHaveBeenCalled();
  });
  it('rejeita paginação inválida', async () => {
    const { listRooms, rooms } = makeSut();
    await expect(listRooms.execute(0, -1)).rejects.toBeInstanceOf(BadRequestError);
    expect(rooms.list).not.toHaveBeenCalled();
  });
});

const validCredentials = { username: 'ana', password: 'senha' };
const validRoom = { name: 'Sala', capacity: 10, location: 'Andar 1' };

describe('validações de cadastro e login', () => {
  const invalidCredentials: Array<[string, unknown, string]> = [
    ['undefined', undefined, 'Dados obrigatórios'],
    ['null', null, 'Dados obrigatórios'],
    ['tipo inválido', 'dados', 'Dados'],
    ['array', [], 'Dados'],
    ['campo desconhecido', { ...validCredentials, extra: true }, 'Dados'],
    ['username ausente', { password: 'senha' }, 'Dados'],
    ['username não textual', { ...validCredentials, username: 1 }, 'Nome de usuário inválido'],
    ['username vazio', { ...validCredentials, username: '' }, 'O nome de usuário deve ter entre 1 e 100 caracteres'],
    ['username longo', { ...validCredentials, username: 'a'.repeat(101) }, 'O nome de usuário deve ter entre 1 e 100 caracteres'],
    ['senha ausente', { username: 'ana' }, 'Dados'],
    ['senha não textual', { ...validCredentials, password: false }, 'A senha é obrigatória'],
    ['senha vazia', { ...validCredentials, password: '' }, 'A senha é obrigatória'],
  ];

  it.each(invalidCredentials)('rejeita cadastro com %s', async (_case, input, message) => {
    const { createUser, users, crypt } = makeSut();
    await expect(createUser.execute(input as never)).rejects.toThrow(message);
    expect(users.findUserByUsername).not.toHaveBeenCalled();
    expect(users.createUser).not.toHaveBeenCalled();
    expect(crypt.hash).not.toHaveBeenCalled();
  });

  it.each(invalidCredentials)('rejeita login com %s', async (_case, input, message) => {
    const { login, users, crypt, tokens } = makeSut();
    await expect(login.execute(input as never)).rejects.toThrow(message);
    expect(users.findCredentialsByUsername).not.toHaveBeenCalled();
    expect(crypt.compare).not.toHaveBeenCalled();
    expect(tokens.encode).not.toHaveBeenCalled();
  });

  it.each([null, 'INVALID', 1])('rejeita perfil inválido %p', async (role) => {
    const { createUser, users } = makeSut();
    await expect(createUser.execute({ ...validCredentials, role } as never)).rejects.toThrow('Perfil de usuário inválido');
    expect(users.findUserByUsername).not.toHaveBeenCalled();
  });

  it.each([1, 100])('aceita username com %i caracteres', async (length) => {
    const { createUser, login, users, crypt, tokens } = makeSut();
    const username = 'a'.repeat(length);
    const user = { id: 'id', username, role: 'COMMON_USER' as const };
    users.findUserByUsername.mockResolvedValue(null);
    users.createUser.mockResolvedValue(user as never);
    crypt.hash.mockResolvedValue('hash');
    await expect(createUser.execute({ username, password: 'x' })).resolves.toEqual(user);
    users.findCredentialsByUsername.mockResolvedValue({ ...user, passwordHash: 'hash' } as never);
    crypt.compare.mockResolvedValue(true);
    tokens.encode.mockReturnValue('token');
    await expect(login.execute({ username, password: 'x' })).resolves.toEqual({ token: 'token' });
  });
});

describe('validações de criação e edição de salas', () => {
  const invalidInputs: Array<[string, unknown, string]> = [
    ['undefined', undefined, 'Dados obrigatórios'],
    ['null', null, 'Dados obrigatórios'],
    ['tipo inválido', 'dados', 'Dados da sala inválidos'],
    ['array', [], 'Dados da sala inválidos'],
    ['campo desconhecido', { ...validRoom, extra: true }, 'Dados da sala inválidos'],
    ['nome não textual', { ...validRoom, name: 1 }, 'Nome da sala inválido'],
    ['nome vazio', { ...validRoom, name: '' }, 'O nome da sala deve ter entre 1 e 100 caracteres'],
    ['nome em branco', { ...validRoom, name: '  ' }, 'O nome da sala deve ter entre 1 e 100 caracteres'],
    ['nome longo', { ...validRoom, name: 'a'.repeat(101) }, 'O nome da sala deve ter entre 1 e 100 caracteres'],
    ['capacidade textual', { ...validRoom, capacity: '10' }, 'A capacidade deve ser um inteiro positivo'],
    ['capacidade zero', { ...validRoom, capacity: 0 }, 'A capacidade deve ser um inteiro positivo'],
    ['capacidade negativa', { ...validRoom, capacity: -1 }, 'A capacidade deve ser um inteiro positivo'],
    ['capacidade decimal', { ...validRoom, capacity: 1.5 }, 'A capacidade deve ser um inteiro positivo'],
    ['capacidade acima do limite', { ...validRoom, capacity: 2147483648 }, 'A capacidade deve ser um inteiro positivo'],
    ['localização não textual', { ...validRoom, location: null }, 'Localização inválida'],
    ['localização vazia', { ...validRoom, location: '' }, 'A localização deve ter entre 1 e 255 caracteres'],
    ['localização em branco', { ...validRoom, location: '  ' }, 'A localização deve ter entre 1 e 255 caracteres'],
    ['localização longa', { ...validRoom, location: 'a'.repeat(256) }, 'A localização deve ter entre 1 e 255 caracteres'],
    ['status inválido', { ...validRoom, active: 'false' }, 'O status da sala deve ser booleano'],
  ];

  it.each(invalidInputs)('rejeita criação com %s', async (_case, input, message) => {
    const { createRoom, rooms } = makeSut();
    await expect(createRoom.execute(input as never)).rejects.toThrow(message);
    expect(rooms.create).not.toHaveBeenCalled();
  });
  it.each(invalidInputs)('rejeita edição com %s', async (_case, input, message) => {
    const { updateRoom, rooms } = makeSut();
    await expect(updateRoom.execute(id, input as never)).rejects.toThrow(message);
    expect(rooms.update).not.toHaveBeenCalled();
  });
  it.each(['name', 'capacity', 'location'])('exige %s na criação', async (field) => {
    const { createRoom, rooms } = makeSut();
    const input: Record<string, unknown> = { ...validRoom };
    delete input[field];
    await expect(createRoom.execute(input as never)).rejects.toBeInstanceOf(BadRequestError);
    expect(rooms.create).not.toHaveBeenCalled();
  });
  it.each([{}, { name: undefined }])('rejeita edição sem campos definidos', async (input) => {
    const { updateRoom, rooms } = makeSut();
    await expect(updateRoom.execute(id, input)).rejects.toThrow('Informe pelo menos um campo');
    expect(rooms.update).not.toHaveBeenCalled();
  });
  it.each([undefined, null, 123, '', 'não é uuid'])('rejeita identificador inválido %p', async (value) => {
    const { updateRoom, rooms } = makeSut();
    await expect(updateRoom.execute(value as never, { name: 'Sala' })).rejects.toThrow('Identificador da sala inválido');
    expect(rooms.update).not.toHaveBeenCalled();
  });
  it('aceita os limites dos campos e preserva os valores', async () => {
    const { createRoom, updateRoom, rooms } = makeSut();
    const input = { name: 'a'.repeat(100), capacity: 2147483647, location: 'b'.repeat(255), active: false };
    rooms.create.mockResolvedValue({ id, ...input });
    rooms.update.mockResolvedValue({ id, ...input });
    await expect(createRoom.execute(input)).resolves.toEqual({ id, ...input });
    await expect(updateRoom.execute(id, input)).resolves.toEqual({ id, ...input });
    expect(rooms.create).toHaveBeenCalledWith(input);
    expect(rooms.update).toHaveBeenCalledWith(id, input);
  });
});

describe('validações de paginação', () => {
  it.each([undefined, null, '1', NaN, 1.5, -1, 0, 101])('rejeita limite inválido %p', async (limit) => {
    const { listRooms, rooms } = makeSut();
    await expect(listRooms.execute(limit as never, 0)).rejects.toThrow('O limite deve ser um inteiro entre 1 e 100');
    expect(rooms.list).not.toHaveBeenCalled();
  });
  it.each([undefined, null, '0', NaN, 0.5, -1, 2147483648])('rejeita offset inválido %p', async (offset) => {
    const { listRooms, rooms } = makeSut();
    await expect(listRooms.execute(10, offset as never)).rejects.toThrow('O deslocamento deve ser um inteiro não negativo');
    expect(rooms.list).not.toHaveBeenCalled();
  });
  it.each([[1, 0], [100, 2147483647]])('aceita limit %i e offset %i', async (limit, offset) => {
    const { listRooms, rooms } = makeSut();
    rooms.list.mockResolvedValue({ rooms: [], total: 0 });
    await expect(listRooms.execute(limit, offset)).resolves.toEqual({ rooms: [], total: 0, limit, offset });
    expect(rooms.list).toHaveBeenCalledWith(limit, offset);
  });
});
