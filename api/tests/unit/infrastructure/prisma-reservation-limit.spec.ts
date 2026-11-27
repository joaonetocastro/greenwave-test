import { PrismaClient } from '@prisma/client';
import { PrismaReservationRepository } from '../../../src/infrastructure/repositories/prisma-reservation-repository';

const input = { roomId: '6e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', userId: '5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', startAt: new Date('2030-01-01T15:00:00Z'), endAt: new Date('2030-01-01T16:00:00Z') };
function makeSut() {
  const transaction = { $queryRaw: jest.fn().mockResolvedValue([{ id: input.userId }]), reservation: { count: jest.fn().mockResolvedValue(2), create: jest.fn().mockResolvedValue({ ...input, id: 'reservation' }) } };
  const prisma = { $transaction: jest.fn(async (fn) => fn(transaction)) };
  return { transaction, sut: new PrismaReservationRepository(prisma as unknown as PrismaClient) };
}
it('bloqueia o usuário e fornece contagem e criação na mesma transação', async () => {
  const { sut, transaction } = makeSut();
  const now = new Date('2029-01-01T00:00:00Z');
  const result = await sut.withUserLock(input.userId, async (repository) => {
    expect(repository).toBeInstanceOf(PrismaReservationRepository);
    expect(await repository.countFutureActive(input.userId, now)).toBe(2);
    return repository.create(input);
  });
  expect(result).toEqual({ ...input, id: 'reservation' });
  expect(transaction.reservation.count).toHaveBeenCalledWith({ where: { userId: input.userId, status: 'ACTIVE', startAt: { gt: now } } });
  expect(transaction.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(transaction.reservation.count.mock.invocationCallOrder[0]);
  expect(transaction.reservation.count.mock.invocationCallOrder[0]).toBeLessThan(transaction.reservation.create.mock.invocationCallOrder[0]);
});

it('propaga falha do banco ao contar reservas e não tenta criar', async () => {
  const { sut, transaction } = makeSut();
  const error = new Error('Falha ao consultar reservas');
  transaction.reservation.count.mockRejectedValue(error);
  await expect(sut.withUserLock(input.userId, async (repository) => {
    await repository.countFutureActive(input.userId, new Date());
    return repository.create(input);
  })).rejects.toBe(error);
  expect(transaction.reservation.create).not.toHaveBeenCalled();
});
