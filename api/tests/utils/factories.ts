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
    checkDatabase: jest.fn<Promise<unknown>, []>().mockResolvedValue(undefined),
    createUser: { execute: jest.fn<ReturnType<CreateUserUsecase['execute']>, Parameters<CreateUserUsecase['execute']>>() },
    loginUser: { execute: jest.fn<ReturnType<LoginUserUseCase['execute']>, Parameters<LoginUserUseCase['execute']>>() },
  };
}
