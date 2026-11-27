import { PrismaClient } from '@prisma/client';
import { PrismaReservationRepository } from '../../../src/infrastructure/repositories/prisma-reservation-repository';

it('cancela somente uma reserva ativa dentro do prazo', async () => {
  const updateMany = jest.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  const repository = new PrismaReservationRepository({ reservation: { updateMany } } as unknown as PrismaClient);
  const earliestStart = new Date('2030-01-01T11:00:00Z');
  await expect(repository.cancelIfEligible('id', earliestStart)).resolves.toBe(true);
  expect(updateMany).toHaveBeenCalledWith({ where: { id: 'id', status: 'ACTIVE', startAt: { gte: earliestStart } }, data: { status: 'CANCELLED' } });
  await expect(repository.cancelIfEligible('id', earliestStart)).resolves.toBe(false);
});
