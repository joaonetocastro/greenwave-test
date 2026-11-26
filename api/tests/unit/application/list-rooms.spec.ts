import { ListRoomsUsecase } from '../../../src/application/room/list-rooms';
import { makeRoomRepositoryMock } from '../../utils/factories';

function makeSut() {
  const repository = makeRoomRepositoryMock();
  return { sut: new ListRoomsUsecase(repository), repository };
}

it('retorna a listagem paginada', async () => {
  const { sut, repository } = makeSut();
  const room = { id: 'a', name: 'Sala', capacity: 10, location: '1º andar', active: true };
  repository.list.mockResolvedValue({ rooms: [room], total: 1 });
  await expect(sut.execute(5, 10)).resolves.toEqual({ rooms: [room], total: 1, limit: 5, offset: 10 });
  expect(repository.list).toHaveBeenCalledWith(5, 10);
});
