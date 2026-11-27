import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaReservationRepository } from '../../../src/infrastructure/repositories/prisma-reservation-repository';
import { ConflictError } from '../../../src/shared/errors';

const input = { roomId: '6e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', userId: '5e1c5b05-b3f5-4ed2-a7f6-54535ce72fe8', startAt: new Date('2030-01-01T15:00:00Z'), endAt: new Date('2030-01-01T16:00:00Z') };
function makeSut() {
  const transaction = { $queryRaw: jest.fn().mockResolvedValue([]), reservation: { create: jest.fn() } };
  const prisma = { $transaction: jest.fn(async (fn) => fn(transaction)) };
  return { sut: new PrismaReservationRepository(prisma as unknown as PrismaClient), transaction };
}

describe('violação de sobreposição no banco', () => {
  it.each([
    ['metadados', 'database error', { constraint: 'reservations_no_overlap' }],
    ['mensagem', 'violates reservations_no_overlap', {}],
  ])('traduz a restrição identificada nos %s em conflito', async (_where, message, meta) => {
    const { sut, transaction } = makeSut();
    transaction.reservation.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError(message, { code: 'P2004', clientVersion: '6.19.3', meta }));
    await expect(sut.withUserLock(input.userId, (repository) => repository.create(input)))
      .rejects.toThrow(new ConflictError('Horário já reservado para esta sala'));
  });
  it('propaga erro de banco que não identifica a restrição', async () => {
    const { sut, transaction } = makeSut();
    const error = new Prisma.PrismaClientKnownRequestError('database error', { code: 'P2004', clientVersion: '6.19.3' });
    transaction.reservation.create.mockRejectedValue(error);
    await expect(sut.withUserLock(input.userId, (repository) => repository.create(input))).rejects.toBe(error);
  });
});
