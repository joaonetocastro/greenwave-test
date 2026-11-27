import { ReservationStatus } from '@prisma/client';
import { isWithinBusinessHours } from '../../../src/application/reservation/business-hours';
import { makeReservations, rooms, users } from '../../../prisma/seed/data';

it('gera reservas futuras dentro das regras e sem sobreposição', () => {
  const now = new Date('2029-12-31T23:59:59Z');
  const reservations = makeReservations(now);
  expect(new Set(reservations.map((reservation) => reservation.id)).size).toBe(reservations.length);
  expect(reservations.some((reservation) => reservation.status === ReservationStatus.CANCELLED)).toBe(true);
  for (const reservation of reservations) {
    expect(reservation.startAt.getTime()).toBeGreaterThan(now.getTime());
    expect(isWithinBusinessHours(reservation.startAt, reservation.endAt)).toBe(true);
    expect(reservation.endAt.getTime() - reservation.startAt.getTime()).toBe(60 * 60 * 1000);
    expect(users.some((user) => user.id === reservation.userId)).toBe(true);
    expect(rooms.some((room) => room.id === reservation.roomId && room.active)).toBe(true);
  }
  const active = reservations.filter((reservation) => reservation.status === ReservationStatus.ACTIVE);
  for (let i = 0; i < active.length; i++) {
    expect(active.filter((reservation) => reservation.userId === active[i].userId).length).toBeLessThanOrEqual(3);
    for (const other of active.slice(i + 1)) {
      expect(active[i].roomId !== other.roomId || active[i].endAt <= other.startAt || other.endAt <= active[i].startAt).toBe(true);
    }
  }
});
