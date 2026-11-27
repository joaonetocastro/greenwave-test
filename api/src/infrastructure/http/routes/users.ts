import { loginThrottle } from '../middlewares/login-throttle';
import { FastifyPluginAsync } from 'fastify';
import { LoginUserUseCase } from '../../../application/user/login-user';
import { CreateUserUsecase } from '../../../application/user/create-user';
import { createUserSchema, loginSchema, CreateUserBody, LoginBody } from './schemas/users';

type UserRoutesOptions = { throttle: ReturnType<typeof loginThrottle>; createUser: Pick<CreateUserUsecase, 'execute'>; loginUser: Pick<LoginUserUseCase, 'execute'> };

export const userRoutes: FastifyPluginAsync<UserRoutesOptions> = async (app, { createUser, loginUser, throttle }) => {
  app.post<{ Body: CreateUserBody }>('/users', {
    schema: createUserSchema,  }, async (request, reply) => {
    const user = await createUser.execute(request.body);
    return reply.code(201).send(user);
  });
  app.post<{ Body: LoginBody }>('/login', {
    schema: loginSchema, preHandler: [throttle], }, async (request) => loginUser.execute(request.body));
};
