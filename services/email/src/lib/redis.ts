import { REDIS_HOST, REDIS_PORT, REDIS_URL } from "@/config";
import { Redis } from "ioredis";

export const redis = REDIS_URL
  ? new Redis(REDIS_URL)
  : new Redis({
      host: REDIS_HOST,
      port: REDIS_PORT,
    });

redis.on("error", (error) => {
  console.error("Email Redis error:", error);
});

export const pingRedis = async () => {
  await redis.ping();
};

export const closeRedis = async () => {
  await redis.quit().catch(() => undefined);
};

export default redis;
