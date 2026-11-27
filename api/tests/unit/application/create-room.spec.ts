import { CreateRoomUsecase } from '../../../src/application/room/create-room';
import { makeRoomRepositoryMock } from '../../utils/factories';

function makeSut() {
  const repository = makeRoomRepositoryMock();
  return { sut: new CreateRoomUsecase(repository), repository };
}

it('cria uma sala', async () => {
  const { sut, repository } = makeSut();
  const input = { name: ' Sala ', capacity: 10, location: ' 1º andar ' };
  const room = { id: 'a', ...input, active: true };
  repository.create.mockResolvedValue(room);
  await expect(sut.execute(input)).resolves.toEqual(room);
  expect(repository.create).toHaveBeenCalledWith(input);
});
