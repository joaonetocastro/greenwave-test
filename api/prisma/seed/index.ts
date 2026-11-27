import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { examplePassword, makeReservations, rooms, users } from './data';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(examplePassword, 12);
  const reservations = makeReservations(new Date());

  await prisma.$transaction(async (transaction) => {
    for (const user of users) {
      await transaction.user.upsert({ where: { id: user.id }, create: { ...user, passwordHash }, update: {} });
    }
    for (const room of rooms) {
      await transaction.room.upsert({ where: { id: room.id }, create: room, update: {} });
    }
    for (const reservation of reservations) {
      await transaction.reservation.upsert({ where: { id: reservation.id }, create: reservation, update: {} });
    }
  });

  console.log('Dados de exemplo disponíveis: 3 usuários, 3 salas e 4 reservas.');
}

main()
  .catch((error: unknown) => {
    console.error('Falha ao inserir dados de exemplo:', error);
    process.exitCode = 1;
  })
  .finally(async () => { await prisma.$disconnect(); });
