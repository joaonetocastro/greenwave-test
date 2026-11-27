import Redis from 'ioredis';
import { Cache } from '../../application/ports/cache';

export class RedisCache implements Cache {
  constructor(private readonly redis: Redis) {}
  get(key: string): Promise<string | null> { return this.redis.get(key); }
  async set(key: string, value: string, ttlMs?: number): Promise<void> {
    if (ttlMs === undefined) await this.redis.set(key, value);
    else await this.redis.set(key, value, 'PX', ttlMs);
  }
  async delete(key: string): Promise<void> { await this.redis.del(key); }

  async incrementWithExpiry(key: string, ttlMs: number): Promise<{ count: number; ttlMs: number }> {
    const result = await this.redis.multi().pttl(key).incr(key).pexpire(key, ttlMs, 'NX').pttl(key).exec();
    if (!result) throw new Error('Falha na transação Redis');
    for (const [error] of result) if (error) throw error;
    const previousTtl = Number(result[0][1]);
    const count = Number(result[1][1]);
    const remaining = Number(result[3][1]);
    if (previousTtl === -1 || remaining < 0) {
      await this.set(key, '1', ttlMs);
      return { count: 1, ttlMs };
    }
    return { count, ttlMs: remaining };
  }
}
