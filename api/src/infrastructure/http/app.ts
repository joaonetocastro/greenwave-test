import Fastify from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUI from '@fastify/swagger-ui';
import {
  fastifyZodOpenApiPlugin,
  fastifyZodOpenApiTransformers,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-zod-openapi';
import { healthRoutes } from './routes/health';
import { errorHandler } from './middlewares/error-handler';
import { userRoutes } from './routes/users';
import { LoginUserUseCase } from '../../application/user/login-user';
import { CreateUserUsecase } from '../../application/user/create-user';

export function buildApp({ checkDatabase, createUser, loginUser }: {
  checkDatabase: () => Promise<unknown>;
  createUser: Pick<CreateUserUsecase, 'execute'>;
  loginUser: Pick<LoginUserUseCase, 'execute'>;
}) {
  const app = Fastify();
  app.setErrorHandler(errorHandler);
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.register(fastifyZodOpenApiPlugin);
  app.register(swagger, {
    openapi: { openapi: '3.1.0', info: { title: 'Greenwave API', version: '1.0.0' } },
    ...fastifyZodOpenApiTransformers,
  });
  app.register(swaggerUI, { routePrefix: '/docs' });

  app.register(healthRoutes, { checkDatabase });
  app.register(userRoutes, { createUser, loginUser });
  return app;
}
