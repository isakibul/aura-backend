"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRateLimiter = void 0;
const rate_limiter_flexible_1 = require("rate-limiter-flexible");
const redis_1 = require("../lib/redis");
const createRateLimiter = ({ windowMs, max, keyPrefix, }) => {
    const points = max;
    const durationSeconds = Math.max(1, Math.floor(windowMs / 1000));
    const memoryLimiter = new rate_limiter_flexible_1.RateLimiterMemory({
        points,
        duration: durationSeconds,
        keyPrefix,
    });
    const redisLimiter = redis_1.redis &&
        new rate_limiter_flexible_1.RateLimiterRedis({
            storeClient: redis_1.redis,
            points,
            duration: durationSeconds,
            keyPrefix,
            insuranceLimiter: memoryLimiter,
        });
    return async (req, res, next) => {
        const identifier = req.body?.email ||
            req.headers["x-forwarded-for"] ||
            req.ip ||
            "anonymous";
        const key = `${keyPrefix}:${identifier}`;
        try {
            if (redisLimiter) {
                await (0, redis_1.ensureRedisConnected)();
                await redisLimiter.consume(key, 1);
            }
            else {
                await memoryLimiter.consume(key, 1);
            }
            return next();
        }
        catch {
            return res.status(429).json({
                message: "Too many attempts, please try again later.",
            });
        }
    };
};
exports.createRateLimiter = createRateLimiter;
//# sourceMappingURL=rateLimit.js.map