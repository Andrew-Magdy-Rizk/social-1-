import { createClient, type RedisClientType } from "redis";
import { env } from "./env.js";
export class RedisService {
  private readonly client: RedisClientType;
  constructor() {
    this.client = createClient({ url: env.REDIS_URL });
    this.client.on("error", () => undefined);
  }
  async connect() {
    if (!this.client.isOpen) await this.client.connect();
  }
  async get<T>(key: string): Promise<T | null> {
    const value = await this.client.get(key);
    return value ? (JSON.parse(value) as T) : null;
  }
  async set(key: string, value: unknown, ttlSeconds: number) {
    await this.client.set(key, JSON.stringify(value), { EX: ttlSeconds });
  }
  async delete(key: string) {
    await this.client.del(key);
  }
  async increment(key: string, ttlSeconds: number) {
    const count = await this.client.incr(key);
    if (count === 1) await this.client.expire(key, ttlSeconds);
    return count;
  }
}
export const redis = new RedisService();
