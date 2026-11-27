import { Room } from '../../domain/room';

export interface ReservationInput { roomId: string; userId: string; startAt: Date; endAt: Date }
export interface Reservation extends ReservationInput { id: string; status: 'ACTIVE' | 'CANCELLED'; createdAt: Date; updatedAt: Date }
export type ReservationWithRoom = Reservation & { room: Room & { createdAt: Date; updatedAt: Date } };
export interface ReservationFilters { roomId?: string; userId?: string; startAt?: Date; endAt?: Date; limit: number; offset: number }
export interface ReservationRepository {
  findById(id: string): Promise<Reservation | null>;
  cancelIfEligible(id: string, earliestStart: Date): Promise<boolean>;
  roomIsActive(id: string): Promise<boolean | null>;
  listActiveIntervals(roomId: string, startAt: Date, endAt: Date): Promise<{ startAt: Date; endAt: Date }[]>;
  hasConflict(input: ReservationInput): Promise<boolean>;
  countFutureActive(userId: string, now: Date): Promise<number>;
  create(input: ReservationInput): Promise<Reservation>;
  withUserLock<T>(userId: string, operation: (repository: ReservationRepository) => Promise<T>): Promise<T>;
  list(filters: ReservationFilters): Promise<{ reservations: ReservationWithRoom[]; total: number }>;
}
