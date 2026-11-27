import { FastifyPluginAsync } from 'fastify';
import { createReservationSchema, listReservationsSchema, CreateReservationBody, ReservationQuery } from './schemas/reservations';
import { authenticate } from '../middlewares/authenticate';
import { CreateReservationUsecase } from '../../../application/reservation/create-reservation';
import { ListReservationsUsecase } from '../../../application/reservation/list-reservations';

type Options = { createReservation: Pick<CreateReservationUsecase, 'execute'>; listReservations: Pick<ListReservationsUsecase, 'execute'>; auth: ReturnType<typeof authenticate> };
export const reservationRoutes: FastifyPluginAsync<Options> = async (app, { createReservation, listReservations, auth }) => {
  app.post<{ Body: CreateReservationBody }>('/reservations', { onRequest: [auth], schema: createReservationSchema }, async (request, reply) => reply.code(201).send(await createReservation.execute({ ...request.body, userId: request.auth!.sub, startAt: new Date(request.body.startAt), endAt: new Date(request.body.endAt) })));
  app.get<{ Querystring: ReservationQuery }>('/reservations', { onRequest: [auth], schema: listReservationsSchema }, async (request) => listReservations.execute(request.auth!, { ...request.query, startAt: request.query.startAt ? new Date(request.query.startAt) : undefined, endAt: request.query.endAt ? new Date(request.query.endAt) : undefined }));
};
