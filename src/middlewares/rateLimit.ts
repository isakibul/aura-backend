import type { NextFunction, Request, Response } from "express";
import { RateLimiterMemory, RateLimiterRedis } from "rate-limiter-flexible";
import { redis } from "@/lib/redis";

type RateLimitOptions = {
  windowMs: number;
  max: number;
  keyPrefix: string;
};

export const createRateLimiter = ({
  windowMs,
  max,
  keyPrefix,
}: RateLimitOptions) => {
  const points = max;
  const durationSeconds = Math.max(1, Math.floor(windowMs / 1000));

  const memoryLimiter = new RateLimiterMemory({
    points,
    duration: durationSeconds,
    keyPrefix,
  });

  const redisLimiter =
    process.env.NODE_ENV !== "test"
      ? new RateLimiterRedis({
          storeClient: redis,
          points,
          duration: durationSeconds,
          keyPrefix,
          insuranceLimiter: memoryLimiter,
        })
      : null;

  return async (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const identifier = req.user?.id
      ? `${req.user.id}:${ip}`
      : email
        ? `${ip}:${email}`
        : ip;
    const key = `${keyPrefix}:${identifier}`;

    try {
      if (redisLimiter) {
        await redisLimiter.consume(key, 1);
      } else {
        await memoryLimiter.consume(key, 1);
      }

      return next();
    } catch {
      return res.status(429).json({
        message: "Too many attempts, please try again later.",
      });
    }
  };
};
