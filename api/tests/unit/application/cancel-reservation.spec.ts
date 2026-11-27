import { makeCacheMock } from '../../utils/factories';
import { CancelReservationUsecase } from '../../../src/application/reservation/cancel-reservation';
import { ReservationRepository } from '../../../src/application/ports/reservation-repository';
import { UserRole } from '../../../src/domain/user';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../../src/shared/errors';

const id = '6e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8';
const actor = { sub: 'user', role: UserRole.COMMON_USER };
const now = new Date('2030-01-01T10:00:00Z');
function makeSut() {
  const reservation = { id, userId: actor.sub, roomId: id, startAt: new Date('2030-01-01T11:00:00Z'), endAt: new Date('2030-01-01T12:00:00Z'), status: 'ACTIVE' as const, createdAt: now, updatedAt: now };
  const repository: jest.Mocked<ReservationRepository> = { findById: jest.fn().mockResolvedValue(reservation), cancelIfEligible: jest.fn().mockResolvedValue(true), roomIsActive: jest.fn(), listActiveIntervals: jest.fn(), hasConflict: jest.fn(), countFutureActive: jest.fn(), create: jest.fn(), withUserLock: jest.fn(), list: jest.fn() };
  return { sut: new CancelReservationUsecase(repository, makeCacheMock()), repository, reservation };
}
describe('cancelamento de reserva', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(now));
  afterEach(() => jest.useRealTimers());
  it.each([0, 1])('aceita pelo menos uma hora de antecedência (%i ms além do limite)', async (extra) => {
    const { sut, repository, reservation } = makeSut();
    repository.findById.mockResolvedValue({ ...reservation, startAt: new Date(now.getTime() + 3600000 + extra) });
    await sut.execute(actor, id);
    expect(repository.cancelIfEligible).toHaveBeenCalledWith(id, new Date(now.getTime() + 3600000));
  });
  it('rejeita menos de uma hora de antecedência', async () => {
    const { sut, repository, reservation } = makeSut();
    repository.findById.mockResolvedValue({ ...reservation, startAt: new Date(now.getTime() + 3599999) });
    await expect(sut.execute(actor, id)).rejects.toBeInstanceOf(ConflictError);
    expect(repository.cancelIfEligible).not.toHaveBeenCalled();
  });
  it('verifica identificação, existência, propriedade e status', async () => {
    const { sut, repository, reservation } = makeSut();
    await expect(sut.execute(actor, 'invalid')).rejects.toBeInstanceOf(BadRequestError);
    repository.findById.mockResolvedValueOnce(null);
    await expect(sut.execute(actor, id)).rejects.toBeInstanceOf(NotFoundError);
    repository.findById.mockResolvedValueOnce({ ...reservation, userId: 'other' });
    await expect(sut.execute(actor, id)).rejects.toBeInstanceOf(ForbiddenError);
    repository.findById.mockResolvedValueOnce({ ...reservation, status: 'CANCELLED' });
    await expect(sut.execute(actor, id)).rejects.toBeInstanceOf(ConflictError);
    expect(repository.cancelIfEligible).not.toHaveBeenCalled();
  });
  it('permite ao administrador cancelar reserva de outro usuário', async () => {
    const { sut } = makeSut();
    await expect(sut.execute({ sub: 'admin', role: UserRole.ADMIN }, id)).resolves.toBeUndefined();
  });
  it('rejeita quando a reserva mudou antes da atualização', async () => {
    const { sut, repository } = makeSut();
    repository.cancelIfEligible.mockResolvedValue(false);
    await expect(sut.execute(actor, id)).rejects.toBeInstanceOf(ConflictError);
  });
});
