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
import { CreateUserUSecase } from '../../application/user/create-user';

export function buildApp({ checkDatabase, createUser }: {
  checkDatabase: () => Promise<unknown>;
  createUser: Pick<CreateUserUSecase, 'execute'>;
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
  app.register(userRoutes, { createUser });
  return app;
}
