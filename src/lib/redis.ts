import Redis from "ioredis";
import { REDIS_HOST, REDIS_PORT, REDIS_URL } from "@/config";

export const createRedisClient = () => {
  return REDIS_URL
    ? new Redis(REDIS_URL, { maxRetriesPerRequest: null })
    : new Redis({
        host: REDIS_HOST,
        port: REDIS_PORT,
        maxRetriesPerRequest: null,
      });
};

export const redis = createRedisClient();

export const closeRedis = async () => {
  if (redis.status === "end") {
    return;
  }
  try {
    await redis.quit();
  } catch {
    redis.disconnect();
  }
};
