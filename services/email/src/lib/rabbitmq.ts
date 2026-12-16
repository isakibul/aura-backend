import amqp from "amqplib";
import {
  ORDER_DLX,
  ORDER_RETRY_EXCHANGE,
  QUEUE_MAX_RETRIES,
  QUEUE_RETRY_DELAY_MS,
  QUEUE_URL,
} from "@/config";

type QueueHandler = (message: string) => Promise<void>;

const retryHeader = "x-retry-count";

export const assertRabbitConnection = async () => {
  const connection = await amqp.connect(QUEUE_URL);
  await connection.close();
};

const setupQueue = async (
  channel: amqp.Channel,
  queue: string,
  routingKey: string,
  sourceExchange: string,
) => {
  await channel.assertExchange(sourceExchange, "direct", { durable: true });
  await channel.assertExchange(ORDER_RETRY_EXCHANGE, "direct", {
    durable: true,
  });
  await channel.assertExchange(ORDER_DLX, "direct", { durable: true });

  await channel.assertQueue(queue, { durable: true });
  await channel.bindQueue(queue, sourceExchange, routingKey);

  await channel.assertQueue(`${queue}.retry`, {
    durable: true,
    arguments: {
      "x-message-ttl": QUEUE_RETRY_DELAY_MS,
      "x-dead-letter-exchange": sourceExchange,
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

  const targetExchange =
    retryCount >= QUEUE_MAX_RETRIES ? ORDER_DLX : ORDER_RETRY_EXCHANGE;

  channel.publish(targetExchange, routingKey, msg.content, {
    contentType: msg.properties.contentType,
    deliveryMode: 2,
    headers,
    messageId: msg.properties.messageId,
    timestamp: Math.floor(Date.now() / 1000),
  });
  await channel.waitForConfirms();
};

const activeConnections = new Set<amqp.ChannelModel>();
let shuttingDown = false;

export const closeRabbitConsumers = async () => {
  shuttingDown = true;
  await Promise.all(
    Array.from(activeConnections).map((conn) =>
      conn.close().catch(() => undefined),
    ),
  );
  activeConnections.clear();
};

export const receiveFromQueue = async (
  queue: string,
  routingKey: string,
  sourceExchange: string,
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
    activeConnections.add(connection);
    channel = await connection.createConfirmChannel();
  } catch (error) {
    if (shuttingDown) return;
    const delayMs = Math.min(30000, 1000 * 2 ** Math.min(attempt, 5));
    console.error(
      `RabbitMQ connect failed for ${queue}, retrying in ${delayMs}ms`,
      error,
    );
    setTimeout(() => {
      void receiveFromQueue(
        queue,
        routingKey,
        sourceExchange,
        callback,
        attempt + 1,
      );
    }, delayMs).unref();
    return;
  }

  let reconnecting = false;
  const scheduleReconnect = () => {
    if (shuttingDown || reconnecting) return;
    reconnecting = true;
    activeConnections.delete(connection);
    setTimeout(() => {
      void receiveFromQueue(queue, routingKey, sourceExchange, callback, 1);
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

  await setupQueue(channel, queue, routingKey, sourceExchange);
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
