import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { LoginUserUseCase } from '../../../application/user/login-user';
import { CreateUserUsecase } from '../../../application/user/create-user';
import { UserRole } from '../../../domain/user';

const createUserBody = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1),
  role: z.nativeEnum(UserRole).optional(),
}).strict();

const loginBody = z.object({ username: z.string().min(1).max(100), password: z.string().min(1) }).strict();

type UserRoutesOptions = { createUser: Pick<CreateUserUsecase, 'execute'>; loginUser: Pick<LoginUserUseCase, 'execute'> };

export const userRoutes: FastifyPluginAsync<UserRoutesOptions> = async (app, { createUser, loginUser }) => {
  const errorResponse = z.object({ message: z.string() });
  app.post<{ Body: z.infer<typeof createUserBody> }>('/users', {
    schema: {
      tags: ['User'],
      description: 'Cria um usuário',
      body: createUserBody,
      response: {
        201: z.object({ id: z.string(), username: z.string(), role: z.nativeEnum(UserRole) }),
        400: errorResponse,
        409: errorResponse,
        422: errorResponse,
        500: errorResponse,
      },
    },
  }, async (request, reply) => {
    const user = await createUser.execute(request.body);
    return reply.code(201).send(user);
  });
  app.post<{ Body: z.infer<typeof loginBody> }>('/login', {
    schema: {
      tags: ['User'],
      description: 'Autentica um usuário',
      body: loginBody,
      response: { 200: z.object({ token: z.string() }), 400: errorResponse, 401: errorResponse, 500: errorResponse },
    },
  }, async (request) => loginUser.execute(request.body));
};
