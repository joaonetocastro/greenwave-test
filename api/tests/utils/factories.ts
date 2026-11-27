import { FastifyRequest } from 'fastify';
import { ReservationRepository } from '../../src/application/ports/reservation-repository';
import { Cache } from '../../src/application/ports/cache';
import { RoomRepository } from '../../src/application/ports/room-repository';
import { CreateRoomUsecase } from '../../src/application/room/create-room';
import { UpdateRoomUsecase } from '../../src/application/room/update-room';
import { ListRoomsUsecase } from '../../src/application/room/list-rooms';
import { IUserRepository } from '../../src/application/ports/user-repository';
import { PasswordCrypt } from '../../src/application/ports/password-crypt';
import { TokenService } from '../../src/application/ports/token-service';
import { CreateUserUsecase } from '../../src/application/user/create-user';
import { LoginUserUseCase } from '../../src/application/user/login-user';

export function makeUserRepositoryMock(): jest.Mocked<IUserRepository> {
  return { createUser: jest.fn(), findUserByUsername: jest.fn(), findCredentialsByUsername: jest.fn() };
}

export function makePasswordCryptMock(): jest.Mocked<PasswordCrypt> {
  return { hash: jest.fn(), compare: jest.fn() };
}

export function makeTokenServiceMock(): jest.Mocked<TokenService> {
  return { encode: jest.fn(), verify: jest.fn() };
}

export function makeHttpDependencies() {
  return {
    throttle: jest.fn(async () => {}),
    roomAvailability: { execute: jest.fn() },
    cancelReservation: { execute: jest.fn() },
    createReservation: { execute: jest.fn() },
    listReservations: { execute: jest.fn() },
    createRoom: { execute: jest.fn<ReturnType<CreateRoomUsecase['execute']>, Parameters<CreateRoomUsecase['execute']>>() },
    updateRoom: { execute: jest.fn<ReturnType<UpdateRoomUsecase['execute']>, Parameters<UpdateRoomUsecase['execute']>>() },
    listRooms: { execute: jest.fn<ReturnType<ListRoomsUsecase['execute']>, Parameters<ListRoomsUsecase['execute']>>() },
    auth: jest.fn(async (_request: FastifyRequest) => {}),
    checkDatabase: jest.fn<Promise<unknown>, []>().mockResolvedValue(undefined),
    createUser: { execute: jest.fn<ReturnType<CreateUserUsecase['execute']>, Parameters<CreateUserUsecase['execute']>>() },
    loginUser: { execute: jest.fn<ReturnType<LoginUserUseCase['execute']>, Parameters<LoginUserUseCase['execute']>>() },
  };
}

export function makeRoomRepositoryMock(): jest.Mocked<RoomRepository> {
  return { create: jest.fn(), update: jest.fn(), list: jest.fn() };
}

export function makeCacheMock(): jest.Mocked<Cache> {
  return { get: jest.fn().mockResolvedValue(null), set: jest.fn().mockResolvedValue(undefined), delete: jest.fn().mockResolvedValue(undefined), incrementWithExpiry: jest.fn() };
}

export function makeReservationRepositoryMock(): jest.Mocked<ReservationRepository> {
  return {
    findById: jest.fn(), cancelIfEligible: jest.fn(), roomIsActive: jest.fn(),
    listActiveIntervals: jest.fn(), hasConflict: jest.fn(), countFutureActive: jest.fn(),
    create: jest.fn(), withUserLock: jest.fn(), list: jest.fn(),
  };
}
