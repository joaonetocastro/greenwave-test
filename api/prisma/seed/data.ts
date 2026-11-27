import { ReservationStatus, UserRole } from '@prisma/client';

export const examplePassword = 'greenwave123';

export const users = [
  { id: '9c2a0000-0000-4000-8000-000000000001', username: 'exemplo.admin', role: UserRole.ADMIN },
  { id: '9c2a0000-0000-4000-8000-000000000002', username: 'exemplo.ana', role: UserRole.COMMON_USER },
  { id: '9c2a0000-0000-4000-8000-000000000003', username: 'exemplo.bruno', role: UserRole.COMMON_USER },
];

export const rooms = [
  { id: '9c2b0000-0000-4000-8000-000000000001', name: 'Sala Atlântico', capacity: 8, location: '1º andar', active: true },
  { id: '9c2b0000-0000-4000-8000-000000000002', name: 'Sala Maré', capacity: 4, location: '2º andar', active: true },
  { id: '9c2b0000-0000-4000-8000-000000000003', name: 'Sala Coral', capacity: 12, location: 'Térreo', active: false },
];

/** Datas futuras, em horário comercial de São Paulo, independentemente do fuso do processo. */
export function makeReservations(now: Date) {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 2));
  const at = (hour: number) => new Date(day.getTime() + hour * 60 * 60 * 1000);
  return [
    { id: '9c2c0000-0000-4000-8000-000000000001', roomId: rooms[0].id, userId: users[1].id, startAt: at(13), endAt: at(14), status: ReservationStatus.ACTIVE },
    { id: '9c2c0000-0000-4000-8000-000000000002', roomId: rooms[0].id, userId: users[2].id, startAt: at(15), endAt: at(16), status: ReservationStatus.ACTIVE },
    { id: '9c2c0000-0000-4000-8000-000000000003', roomId: rooms[1].id, userId: users[1].id, startAt: at(14), endAt: at(15), status: ReservationStatus.ACTIVE },
    { id: '9c2c0000-0000-4000-8000-000000000004', roomId: rooms[1].id, userId: users[2].id, startAt: at(16), endAt: at(17), status: ReservationStatus.CANCELLED },
  ];
}
