import dotenv from 'dotenv';

dotenv.config({ path: '.env.dev', quiet: true });
import { createContainer } from '../container';
import { logger } from '../../shared/logger';

const { app } = createContainer();

app.listen({ host: '0.0.0.0', port: Number(process.env.PORT || 3000) })
  .then((address) => logger.info(`API disponível em ${address}`))
  .catch(async (error: unknown) => {
    logger.error('Falha ao iniciar a API', { error: String(error) });
    await app.close();
    process.exitCode = 1;
  });
