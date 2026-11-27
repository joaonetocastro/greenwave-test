import { loginThrottle } from './middlewares/login-throttle';
import { CancelReservationUsecase } from '../../application/reservation/cancel-reservation';
import { RoomAvailabilityUsecase } from '../../application/reservation/room-availability';
import { CreateReservationUsecase } from '../../application/reservation/create-reservation';
import { ListReservationsUsecase } from '../../application/reservation/list-reservations';
import { reservationRoutes } from './routes/reservations';
import Fastify from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUI from '@fastify/swagger-ui';
import {
  fastifyZodOpenApiPlugin,
  fastifyZodOpenApiTransformers,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-zod-openapi';
import { CreateRoomUsecase } from '../../application/room/create-room';
import { UpdateRoomUsecase } from '../../application/room/update-room';
import { ListRoomsUsecase } from '../../application/room/list-rooms';
import { authenticate } from './middlewares/authenticate';
import { roomRoutes } from './routes/rooms';
import { healthRoutes } from './routes/health';
import { errorHandler } from './middlewares/error-handler';
import { logRequest } from './middlewares/request-logger';
import { userRoutes } from './routes/users';
import { LoginUserUseCase } from '../../application/user/login-user';
import { CreateUserUsecase } from '../../application/user/create-user';

export function buildApp({ checkDatabase, createUser, loginUser, createRoom, updateRoom, listRooms, createReservation, listReservations, cancelReservation, roomAvailability, auth, throttle }: {
  checkDatabase: () => Promise<unknown>;
  throttle: ReturnType<typeof loginThrottle>;
  createUser: Pick<CreateUserUsecase, 'execute'>;
  loginUser: Pick<LoginUserUseCase, 'execute'>;
  createRoom: Pick<CreateRoomUsecase, 'execute'>;
  updateRoom: Pick<UpdateRoomUsecase, 'execute'>;
  listRooms: Pick<ListRoomsUsecase, 'execute'>;
  createReservation: Pick<CreateReservationUsecase, 'execute'>;
  listReservations: Pick<ListReservationsUsecase, 'execute'>;
  cancelReservation: Pick<CancelReservationUsecase, 'execute'>;
  roomAvailability: Pick<RoomAvailabilityUsecase, 'execute'>;
  auth: ReturnType<typeof authenticate>;
}) {
  const app = Fastify();
  app.setErrorHandler(errorHandler);
  app.addHook('onResponse', logRequest);
  app.decorateRequest('auth', null);
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.register(fastifyZodOpenApiPlugin);
  app.register(swagger, {
    openapi: { openapi: '3.1.0', info: { title: 'Greenwave API', version: '1.0.0' }, components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } } },
    ...fastifyZodOpenApiTransformers,
  });
  app.register(swaggerUI, { routePrefix: '/docs' });

  app.register(healthRoutes, { checkDatabase });
  app.register(userRoutes, { createUser, loginUser, throttle, auth });
  app.register(reservationRoutes, { createReservation, listReservations, cancelReservation, auth });
  app.register(roomRoutes, { createRoom, updateRoom, listRooms, roomAvailability, auth });
  return app;
}
