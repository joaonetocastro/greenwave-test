import Redis from 'ioredis';
import { RedisCache } from '../../../src/infrastructure/redis/redis-cache';

function makeSut() {
  const multi = { pttl: jest.fn(), incr: jest.fn(), pexpire: jest.fn(), exec: jest.fn() };
  multi.pttl.mockReturnValue(multi); multi.incr.mockReturnValue(multi); multi.pexpire.mockReturnValue(multi);
  const redis = { get: jest.fn(), set: jest.fn(), del: jest.fn(), multi: jest.fn().mockReturnValue(multi) };
  return { sut: new RedisCache(redis as unknown as Redis), redis, multi };
}

it('permite gravar, ler e excluir valores', async () => {
  const { sut, redis } = makeSut();
  redis.get.mockResolvedValue('valor');
  await sut.set('chave', 'valor', 1000);
  expect(redis.set).toHaveBeenCalledWith('chave', 'valor', 'PX', 1000);
  await expect(sut.get('chave')).resolves.toBe('valor');
  await sut.delete('chave');
  expect(redis.del).toHaveBeenCalledWith('chave');
});

it('incrementa e configura expiração em uma transação', async () => {
  const { sut, multi } = makeSut();
  multi.exec.mockResolvedValue([[null, -2], [null, 1], [null, 1], [null, 60000]]);
  await expect(sut.incrementWithExpiry('chave', 60000)).resolves.toEqual({ count: 1, ttlMs: 60000 });
  expect(multi.incr).toHaveBeenCalledWith('chave');
  expect(multi.pexpire).toHaveBeenCalledWith('chave', 60000, 'NX');
  expect(multi.pttl).toHaveBeenCalledTimes(2);
});

it('reinicia contador existente sem expiração', async () => {
  const { sut, multi, redis } = makeSut();
  multi.exec.mockResolvedValue([[null, -1], [null, 12], [null, 1], [null, 60000]]);
  await expect(sut.incrementWithExpiry('chave', 60000)).resolves.toEqual({ count: 1, ttlMs: 60000 });
  expect(redis.set).toHaveBeenCalledWith('chave', '1', 'PX', 60000);
});

it('propaga erros dos comandos da transação', async () => {
  const { sut, multi } = makeSut();
  const error = new Error('falha no Redis');
  multi.exec.mockResolvedValue([[null, 1000], [error, null], [null, 0], [null, 1000]]);
  await expect(sut.incrementWithExpiry('chave', 60000)).rejects.toBe(error);
});
