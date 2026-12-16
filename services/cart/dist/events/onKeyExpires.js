"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeKeyExpiryListener = void 0;
const redis_1 = require("../lib/redis");
const services_1 = require("../services");
const redis = (0, redis_1.createRedisClient)();
const CHANNEL_KEY = "__keyevent@0__:expired";
Promise.resolve(redis.config("SET", "notify-keyspace-events", "Ex")).catch((error) => {
    console.warn("Unable to set Redis notify-keyspace-events (managed Redis may restrict CONFIG):", error?.message || error);
});
Promise.resolve(redis.subscribe(CHANNEL_KEY)).catch((error) => {
    console.error("Failed to subscribe to Redis keyspace expiry channel:", error);
});
redis.on("message", async (ch, message) => {
    if (ch === CHANNEL_KEY && message.startsWith("sessions:")) {
        const cartSessionId = message.replace("sessions:", "");
        try {
            const cleared = await (0, services_1.clearCart)(cartSessionId);
            if (cleared) {
                console.log(`Released cart inventory for session:${cartSessionId}`);
            }
        }
        catch (error) {
            console.error(`Failed to release cart inventory for session:${cartSessionId}`, error);
        }
    }
});
const closeKeyExpiryListener = async () => {
    await redis.quit().catch(() => undefined);
};
exports.closeKeyExpiryListener = closeKeyExpiryListener;
//# sourceMappingURL=onKeyExpires.js.map