import { z } from 'zod';
const createBody = z.object({ name: z.string().min(1).max(100).refine((value) => value.trim().length > 0, 'Nome obrigatório'), capacity: z.number().int().positive().max(2147483647), location: z.string().min(1).max(255).refine((value) => value.trim().length > 0, 'Localização obrigatória'), active: z.boolean().optional() }).strict();
const updateBody = createBody.partial().refine((value) => Object.values(value).some((field) => field !== undefined), 'Informe pelo menos um campo');

const params = z.object({ id: z.string().uuid() });
const query = z.object({ limit: z.coerce.number().int().min(1).max(100).default(10), offset: z.coerce.number().int().min(0).max(2147483647).default(0) });
const room = z.object({ id: z.string().uuid(), name: z.string(), capacity: z.number().int(), location: z.string(), active: z.boolean() });
const error = z.object({ message: z.string() });
const security = [{ bearerAuth: [] }];
const errors = { 400: error, 401: error, 403: error, 404: error, 500: error };

export type CreateRoomBody = z.infer<typeof createBody>;
export type UpdateRoomBody = z.infer<typeof updateBody>;
export type RoomParams = z.infer<typeof params>;
export type RoomQuery = z.infer<typeof query>;

export const createRoomSchema = { tags: ['Room'], description: 'Cria uma sala', security, body: createBody, response: { 201: room, ...errors } };
export const updateRoomSchema = { tags: ['Room'], description: 'Edita uma sala', security, params, body: updateBody, response: { 200: room, ...errors } };
export const listRoomsSchema = { tags: ['Room'], description: 'Lista salas com paginação', security, querystring: query, response: { 200: z.object({ rooms: z.array(room), total: z.number(), limit: z.number(), offset: z.number() }), ...errors } };

const availabilityQuery = z.object({ day: z.iso.date() }).strict();
export type AvailabilityQuery = z.infer<typeof availabilityQuery>;
export const roomAvailabilitySchema = { tags: ['Room'], description: 'Intervalos disponíveis entre 07:00 e 20:00 no horário de Brasília', security, params, querystring: availabilityQuery, response: { 200: z.object({ roomId: z.uuid(), day: z.iso.date(), active: z.boolean(), available: z.array(z.object({ startAt: z.date(), endAt: z.date() })) }), ...errors } };
