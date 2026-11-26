import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { CreateUserUSecase } from '../../../application/user/create-user';
import { UserRole } from '../../../domain/user';

const createUserBody = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1),
  role: z.nativeEnum(UserRole).optional(),
}).strict();

type UserRoutesOptions = { createUser: Pick<CreateUserUSecase, 'execute'> };

export const userRoutes: FastifyPluginAsync<UserRoutesOptions> = async (app, { createUser }) => {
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
};
