"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redis = void 0;
exports.closeRedis = closeRedis;
exports.ensureRedisConnected = ensureRedisConnected;
const redis_1 = require("redis");
const REDIS_URL = process.env.REDIS_URL;
exports.redis = REDIS_URL && REDIS_URL.length > 0
    ? (0, redis_1.createClient)({
        url: REDIS_URL,
    })
    : null;
exports.redis?.on("error", (err) => {
    console.error("Auth Redis client error:", err);
});
async function closeRedis() {
    if (exports.redis?.isOpen) {
        await exports.redis.quit().catch(() => undefined);
    }
}
let connecting = null;
async function ensureRedisConnected() {
    if (!exports.redis)
        return;
    if (exports.redis.isOpen)
        return;
    if (connecting)
        return connecting;
    connecting = exports.redis.connect().then(() => undefined, (err) => {
        connecting = null;
        throw err;
    });
    try {
        await connecting;
    }
    finally {
        connecting = null;
    }
}
//# sourceMappingURL=redis.js.map