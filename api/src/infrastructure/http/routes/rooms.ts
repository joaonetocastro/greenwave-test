import { RoomAvailabilityUsecase } from '../../../application/reservation/room-availability';
import { FastifyPluginAsync } from 'fastify';
import { CreateRoomUsecase } from '../../../application/room/create-room';
import { UpdateRoomUsecase } from '../../../application/room/update-room';
import { ListRoomsUsecase } from '../../../application/room/list-rooms';
import { authenticate, requireAdmin } from '../middlewares/authenticate';
import { createRoomSchema, updateRoomSchema, listRoomsSchema, CreateRoomBody, UpdateRoomBody, RoomParams, RoomQuery, AvailabilityQuery, roomAvailabilitySchema } from './schemas/rooms';

type Options = { roomAvailability: Pick<RoomAvailabilityUsecase, 'execute'>; createRoom: Pick<CreateRoomUsecase, 'execute'>; updateRoom: Pick<UpdateRoomUsecase, 'execute'>; listRooms: Pick<ListRoomsUsecase, 'execute'>; auth: ReturnType<typeof authenticate> };

export const roomRoutes: FastifyPluginAsync<Options> = async (app, { createRoom, updateRoom, listRooms, roomAvailability, auth }) => {
  app.get<{ Querystring: RoomQuery }>('/rooms', { onRequest: [auth], schema: listRoomsSchema },
    async (request) => listRooms.execute(request.query.limit, request.query.offset));
  app.get<{ Params: RoomParams; Querystring: AvailabilityQuery }>('/rooms/:id/availability', { onRequest: [auth], schema: roomAvailabilitySchema },
    async (request) => roomAvailability.execute(request.params.id, request.query.day));
  app.post<{ Body: CreateRoomBody }>('/rooms', { onRequest: [auth, requireAdmin], schema: createRoomSchema },
    async (request, reply) => reply.code(201).send(await createRoom.execute(request.body)));
  app.patch<{ Params: RoomParams; Body: UpdateRoomBody }>('/rooms/:id', { onRequest: [auth, requireAdmin], schema: updateRoomSchema },
    async (request) => updateRoom.execute(request.params.id, request.body));
};
