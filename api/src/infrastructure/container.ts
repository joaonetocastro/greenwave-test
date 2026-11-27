import { createRedisClient } from './redis/client';
import { RedisCache } from './redis/redis-cache';
import { loginThrottle } from './http/middlewares/login-throttle';
import { CancelReservationUsecase } from '../application/reservation/cancel-reservation';
import { RoomAvailabilityUsecase } from '../application/reservation/room-availability';
import { PrismaReservationRepository } from './repositories/prisma-reservation-repository';
import { CreateReservationUsecase } from '../application/reservation/create-reservation';
import { ListReservationsUsecase } from '../application/reservation/list-reservations';
import { CreateRoomUsecase } from '../application/room/create-room';
import { UpdateRoomUsecase } from '../application/room/update-room';
import { ListRoomsUsecase } from '../application/room/list-rooms';
import { PrismaRoomRepository } from './repositories/prisma-room-repository';
import { PrismaClient } from '@prisma/client';
import { buildApp } from './http/app';
import { authenticate } from './http/middlewares/authenticate';
import { LoginUserUseCase } from '../application/user/login-user';
import { JwtTokenService } from './cryptography/jwt-token-service';
import { CreateUserUsecase } from '../application/user/create-user';
import { BcryptPasswordCrypt } from './cryptography/bcrypt-password-crypt';
import { PrismaUserRepository } from './repositories/prisma-user-repository';

export function createContainer() {
  const prisma = new PrismaClient();
  const redis = createRedisClient(process.env.REDIS_URL ?? 'redis://localhost:6379');
  const cache = new RedisCache(redis);
  const throttle = loginThrottle(cache);
  const repository = new PrismaUserRepository(prisma);
  const passwordCrypt = new BcryptPasswordCrypt();
  const tokens = new JwtTokenService(process.env.JWT_SECRET ?? '');
  const createUser = new CreateUserUsecase(repository, passwordCrypt);
  const loginUser = new LoginUserUseCase(repository, passwordCrypt, tokens);
  const roomRepository = new PrismaRoomRepository(prisma);
  const createRoom = new CreateRoomUsecase(roomRepository);
  const updateRoom = new UpdateRoomUsecase(roomRepository);
  const listRooms = new ListRoomsUsecase(roomRepository);
  const reservationRepository = new PrismaReservationRepository(prisma);
  const createReservation = new CreateReservationUsecase(reservationRepository, cache);
  const cancelReservation = new CancelReservationUsecase(reservationRepository, cache);
  const listReservations = new ListReservationsUsecase(reservationRepository);
  const roomAvailability = new RoomAvailabilityUsecase(reservationRepository, cache);
  const auth = authenticate(tokens);
  const app = buildApp({ checkDatabase: () => prisma.$queryRaw`SELECT 1`, createUser, loginUser, createRoom, updateRoom, listRooms, createReservation, listReservations, cancelReservation, roomAvailability, auth, throttle });

  app.addHook('onReady', async () => { await redis.connect(); });
  app.addHook('onClose', async () => { await prisma.$disconnect(); redis.disconnect(); });

  return { app, createUser, loginUser };
}
