import { createRedisClient } from "@/lib/redis";
import { clearCart } from "@/services";

const redis = createRedisClient();

const CHANNEL_KEY = "__keyevent@0__:expired";
Promise.resolve(redis.config("SET", "notify-keyspace-events", "Ex")).catch(
  (error) => {
    console.warn(
      "Unable to set Redis notify-keyspace-events (managed Redis may restrict CONFIG):",
      error?.message || error,
    );
  },
);
Promise.resolve(redis.subscribe(CHANNEL_KEY)).catch((error) => {
  console.error("Failed to subscribe to Redis keyspace expiry channel:", error);
});

redis.on("message", async (ch, message) => {
  if (ch === CHANNEL_KEY && message.startsWith("sessions:")) {
    const cartSessionId = message.replace("sessions:", "");

    try {
      const cleared = await clearCart(cartSessionId);
      if (cleared) {
        console.log(`Released cart inventory for session:${cartSessionId}`);
      }
    } catch (error) {
      console.error(
        `Failed to release cart inventory for session:${cartSessionId}`,
        error,
      );
    }
  }
});

export const closeKeyExpiryListener = async () => {
  await redis.quit().catch(() => undefined);
};
