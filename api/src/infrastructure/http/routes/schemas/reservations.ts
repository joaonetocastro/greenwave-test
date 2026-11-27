import { z } from 'zod';

const date = z.iso.datetime({ offset: true });
const params = z.object({ id: z.uuid() });
const body = z.object({ roomId: z.uuid(), startAt: date, endAt: date }).strict();
const query = z.object({ roomId: z.uuid().optional(), userId: z.uuid().optional(), startAt: date.optional(), endAt: date.optional(), limit: z.coerce.number().int().min(1).max(100).default(10), offset: z.coerce.number().int().min(0).max(2147483647).default(0) }).strict();
const reservation = z.object({ id: z.uuid(), roomId: z.uuid(), userId: z.uuid(), startAt: z.date(), endAt: z.date(), status: z.enum(['ACTIVE', 'CANCELLED']), createdAt: z.date(), updatedAt: z.date() });
const room = z.object({ id: z.uuid(), name: z.string(), capacity: z.number().int(), location: z.string(), active: z.boolean(), createdAt: z.date(), updatedAt: z.date() });
const reservationWithRoom = reservation.extend({ room });
const error = z.object({ message: z.string() });
const errors = { 400: error, 401: error, 403: error, 404: error, 409: error, 500: error };

export type ReservationParams = z.infer<typeof params>;
export type CreateReservationBody = z.infer<typeof body>;
export type ReservationQuery = z.infer<typeof query>;

export const createReservationSchema = { tags: ['Reservation'], security: [{ bearerAuth: [] }], body, response: { 201: reservation, ...errors } };
export const listReservationsSchema = { tags: ['Reservation'], security: [{ bearerAuth: [] }], querystring: query, response: { 200: z.object({ reservations: z.array(reservationWithRoom), total: z.number(), limit: z.number(), offset: z.number() }), ...errors } };

export const cancelReservationSchema = { tags: ['Reservation'], security: [{ bearerAuth: [] }], params, response: { 204: z.null(), ...errors } };
