import { UpdateRoomUsecase } from '../../../src/application/room/update-room';
import { NotFoundError } from '../../../src/shared/errors';
import { makeRoomRepositoryMock } from '../../utils/factories';

function makeSut() {
  const repository = makeRoomRepositoryMock();
  return { sut: new UpdateRoomUsecase(repository), repository };
}

describe('edição de sala', () => {
  it('edita e desativa a sala', async () => {
    const { sut, repository } = makeSut();
    const room = { id: '5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', name: 'Nova', capacity: 10, location: '1º andar', active: false };
    repository.update.mockResolvedValue(room);
    await expect(sut.execute('5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', { name: ' Nova ', active: false })).resolves.toEqual(room);
    expect(repository.update).toHaveBeenCalledWith('5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', { name: ' Nova ', active: false });
  });
  it('rejeita alteração de sala inexistente', async () => {
    const { sut, repository } = makeSut();
    repository.update.mockResolvedValue(null);
    await expect(sut.execute('5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', { active: false })).rejects.toBeInstanceOf(NotFoundError);
  });
});
