import type Redis from "ioredis";
import { createRedisClient } from "@/lib/redis";
import { clearCart } from "../cart.service";

const CHANNEL_KEY = "__keyevent@0__:expired";
let subscriber: Redis | null = null;

export const startKeyExpiryListener = () => {
  if (subscriber) {
    return;
  }

  const client = createRedisClient();
  subscriber = client;

  Promise.resolve(client.config("SET", "notify-keyspace-events", "Ex")).catch(
    (error) => {
      console.warn(
        "Unable to set Redis notify-keyspace-events (managed Redis may restrict CONFIG):",
        error?.message || error,
      );
    },
  );

  Promise.resolve(client.subscribe(CHANNEL_KEY)).catch((error) => {
    console.error(
      "Failed to subscribe to Redis keyspace expiry channel:",
      error,
    );
  });

  client.on("message", async (ch, message) => {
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
};

export const closeKeyExpiryListener = async () => {
  if (!subscriber) {
    return;
  }
  const client = subscriber;
  subscriber = null;
  await client.quit().catch(() => {
    client.disconnect();
  });
};
