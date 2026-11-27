import { CreateRoomUsecase } from '../../../src/application/room/create-room';
import { logger } from '../../../src/shared/logger';
import { makeRoomRepositoryMock } from '../../utils/factories';

function makeSut() {
  const repository = makeRoomRepositoryMock();
  const log = jest.spyOn(logger, 'error').mockReturnValue(logger);
  return { sut: new CreateRoomUsecase(repository), repository, log };
}

afterEach(() => jest.restoreAllMocks());

it('registra e propaga falha inesperada sem expor dados do erro', async () => {
  const { sut, repository, log } = makeSut();
  const error = new Error('detalhes privados');
  repository.create.mockRejectedValue(error);
  await expect(sut.execute({ name: 'Sala', capacity: 2, location: 'Andar' })).rejects.toBe(error);
  expect(log).toHaveBeenCalledWith('Falha inesperada no caso de uso', { operation: 'create.room', errorType: 'Error' });
});

it('não registra erro esperado de validação', async () => {
  const { sut, log } = makeSut();
  await expect(sut.execute({ name: '', capacity: 2, location: 'Andar' })).rejects.toThrow();
  expect(log).not.toHaveBeenCalled();
});
