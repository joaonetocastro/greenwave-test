import Redis from 'ioredis';
import { logger } from '../../shared/logger';

export function createRedisClient(url: string) {
  const client = new Redis(url, { lazyConnect: true, enableOfflineQueue: false, maxRetriesPerRequest: 1 });
  client.on('error', (error: Error) => logger.error('Falha na conexão com Redis', { errorType: error.name }));
  return client;
}
