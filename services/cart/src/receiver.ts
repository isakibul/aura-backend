import amqp from "amqplib";
import {
  ORDER_DLX,
  ORDER_EXCHANGE,
  ORDER_RETRY_EXCHANGE,
  QUEUE_MAX_RETRIES,
  QUEUE_RETRY_DELAY_MS,
  QUEUE_URL,
} from "@/config";
import redis from "@/lib/redis";
import { clearCart } from "@/services";
import { z } from "zod";

const ClearCartEventSchema = z.object({
  eventId: z.string().min(1),
  orderId: z.string().min(1),
  cartSessionId: z.string().min(1),
  finalized: z.boolean().default(true),
});

type QueueHandler = (message: string) => Promise<void>;

const retryHeader = "x-retry-count";

const setupQueue = async (
  channel: amqp.Channel,
  queue: string,
  routingKey: string,
) => {
  await channel.assertExchange(ORDER_EXCHANGE, "direct", { durable: true });
  await channel.assertExchange(ORDER_RETRY_EXCHANGE, "direct", {
    durable: true,
  });
  await channel.assertExchange(ORDER_DLX, "direct", { durable: true });

  await channel.assertQueue(queue, { durable: true });
  await channel.bindQueue(queue, ORDER_EXCHANGE, routingKey);

  await channel.assertQueue(`${queue}.retry`, {
    durable: true,
    arguments: {
      "x-message-ttl": QUEUE_RETRY_DELAY_MS,
      "x-dead-letter-exchange": ORDER_EXCHANGE,
      "x-dead-letter-routing-key": routingKey,
    },
  });
  await channel.bindQueue(`${queue}.retry`, ORDER_RETRY_EXCHANGE, routingKey);

  await channel.assertQueue(`${queue}.dlq`, { durable: true });
  await channel.bindQueue(`${queue}.dlq`, ORDER_DLX, routingKey);
};

const sendToRetryOrDlq = async (
  channel: amqp.ConfirmChannel,
  msg: amqp.ConsumeMessage,
  routingKey: string,
) => {
  const retryCount = Number(msg.properties.headers?.[retryHeader] || 0);
  const headers = {
    ...msg.properties.headers,
    [retryHeader]: retryCount + 1,
  };

  if (retryCount >= QUEUE_MAX_RETRIES) {
    channel.publish(ORDER_DLX, routingKey, msg.content, {
      contentType: msg.properties.contentType,
      deliveryMode: 2,
      headers,
      messageId: msg.properties.messageId,
      timestamp: Math.floor(Date.now() / 1000),
    });
    await channel.waitForConfirms();
    return;
  }

  channel.publish(ORDER_RETRY_EXCHANGE, routingKey, msg.content, {
    contentType: msg.properties.contentType,
    deliveryMode: 2,
    headers,
    messageId: msg.properties.messageId,
    timestamp: Math.floor(Date.now() / 1000),
  });
  await channel.waitForConfirms();
};

let activeConnection: amqp.ChannelModel | null = null;
let shuttingDown = false;

export const closeCartReceiver = async () => {
  shuttingDown = true;
  await activeConnection?.close().catch(() => undefined);
  activeConnection = null;
};

const receiveFromQueue = async (
  queue: string,
  routingKey: string,
  callback: QueueHandler,
  attempt = 0,
) => {
  if (shuttingDown) {
    return;
  }

  let connection: amqp.ChannelModel;
  let channel: amqp.ConfirmChannel;

  try {
    connection = await amqp.connect(QUEUE_URL);
    activeConnection = connection;
    channel = await connection.createConfirmChannel();
  } catch (error) {
    if (shuttingDown) return;
    const delayMs = Math.min(30000, 1000 * 2 ** Math.min(attempt, 5));
    console.error(
      `Cart RabbitMQ connect failed, retrying in ${delayMs}ms`,
      error,
    );
    setTimeout(() => {
      void receiveFromQueue(queue, routingKey, callback, attempt + 1);
    }, delayMs).unref();
    return;
  }

  let reconnecting = false;
  const scheduleReconnect = () => {
    if (shuttingDown || reconnecting) return;
    reconnecting = true;
    activeConnection = null;
    setTimeout(() => {
      void receiveFromQueue(queue, routingKey, callback, 1);
    }, 3000).unref();
  };

  connection.on("error", (error) => {
    console.error("RabbitMQ connection error", error);
  });
  connection.on("close", () => {
    console.error("RabbitMQ connection closed");
    scheduleReconnect();
  });
  channel.on("error", (error) => {
    console.error("RabbitMQ channel error", error);
  });

  await setupQueue(channel, queue, routingKey);
  channel.prefetch(10);

  await channel.consume(queue, async (msg) => {
    if (!msg) {
      return;
    }

    try {
      await callback(msg.content.toString());
      channel.ack(msg);
    } catch (error) {
      console.error(`Failed to process RabbitMQ message: ${routingKey}`, error);
      try {
        await sendToRetryOrDlq(channel, msg, routingKey);
        channel.ack(msg);
      } catch (retryError) {
        console.error("Failed to publish retry/DLQ message", retryError);
        channel.nack(msg, false, true);
      }
    }
  });
};

receiveFromQueue(
  "cart.clear.requested",
  "cart.clear.requested",
  async (msg) => {
    const parsedMessage = ClearCartEventSchema.parse(JSON.parse(msg));

    const dedupeKey = `cart:event:${parsedMessage.eventId}`;
    const acquired = await redis.set(dedupeKey, "1", "EX", 86400, "NX");
    if (!acquired) {
      console.log(`Duplicate cart clear event ignored: ${parsedMessage.eventId}`);
      return;
    }

    try {
      await clearCart(parsedMessage.cartSessionId, {
        releaseInventory: !parsedMessage.finalized,
      });
    } catch (error) {
      await redis.del(dedupeKey).catch(() => undefined);
      throw error;
    }

    console.log(`Cart cleared for order ${parsedMessage.orderId}`);
  },
).catch((error) => {
  console.error("Failed to start cart RabbitMQ consumer", error);
});
