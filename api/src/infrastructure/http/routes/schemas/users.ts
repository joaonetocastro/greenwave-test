import { z } from 'zod';
import { UserRole } from '../../../../domain/user';

const createUserBody = z.object({ username: z.string().min(1).max(100), password: z.string().min(1), role: z.nativeEnum(UserRole).optional() }).strict();
const loginBody = z.object({ username: z.string().min(1).max(100), password: z.string().min(1) }).strict();
const errorResponse = z.object({ message: z.string() });

export type CreateUserBody = z.infer<typeof createUserBody>;
export type LoginBody = z.infer<typeof loginBody>;

export const createUserSchema = {
  tags: ['User'],
  description: 'Cria um usuário; para criar ADMIN, informe um token de administrador',
  security: [{} as Record<string, string[]>, { bearerAuth: [] }],
  body: createUserBody,
  response: {
    201: z.object({ id: z.string(), username: z.string(), role: z.nativeEnum(UserRole) }),
    400: errorResponse,
    401: errorResponse,
    403: errorResponse,
    409: errorResponse,
    422: errorResponse,
    500: errorResponse,
  },
};

export const loginSchema = {
  tags: ['User'],
  description: 'Autentica um usuário',
  body: loginBody,
  response: { 200: z.object({ token: z.string() }), 400: errorResponse, 401: errorResponse, 429: errorResponse, 500: errorResponse, 503: errorResponse },
};
