import { REDIS_HOST, REDIS_PORT, REDIS_URL } from "@/config";
import { Redis } from "ioredis";

export const createRedisClient = () => {
  const client = REDIS_URL
    ? new Redis(REDIS_URL)
    : new Redis({
        host: REDIS_HOST,
        port: REDIS_PORT,
      });

  client.on("error", (error) => {
    console.error("Cart Redis error:", error);
  });

  return client;
};

export const redis = createRedisClient();

export const pingRedis = async () => {
  await redis.ping();
};

export const closeRedis = async () => {
  await redis.quit().catch(() => undefined);
};

export default redis;
