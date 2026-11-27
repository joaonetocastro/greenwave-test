export interface Cache {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlMs?: number): Promise<void>;
  delete(key: string): Promise<void>;
  incrementWithExpiry(key: string, ttlMs: number): Promise<{ count: number; ttlMs: number }>;
}
