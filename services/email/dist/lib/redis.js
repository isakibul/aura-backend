"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeRedis = exports.pingRedis = exports.redis = void 0;
const config_1 = require("../config");
const ioredis_1 = require("ioredis");
exports.redis = config_1.REDIS_URL
    ? new ioredis_1.Redis(config_1.REDIS_URL)
    : new ioredis_1.Redis({
        host: config_1.REDIS_HOST,
        port: config_1.REDIS_PORT,
    });
exports.redis.on("error", (error) => {
    console.error("Email Redis error:", error);
});
const pingRedis = async () => {
    await exports.redis.ping();
};
exports.pingRedis = pingRedis;
const closeRedis = async () => {
    await exports.redis.quit().catch(() => undefined);
};
exports.closeRedis = closeRedis;
exports.default = exports.redis;
//# sourceMappingURL=redis.js.map