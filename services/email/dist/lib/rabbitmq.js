"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.receiveFromQueue = exports.closeRabbitConsumers = exports.assertRabbitConnection = void 0;
const amqplib_1 = __importDefault(require("amqplib"));
const config_1 = require("../config");
const retryHeader = "x-retry-count";
const assertRabbitConnection = async () => {
    const connection = await amqplib_1.default.connect(config_1.QUEUE_URL);
    await connection.close();
};
exports.assertRabbitConnection = assertRabbitConnection;
const setupQueue = async (channel, queue, routingKey, sourceExchange) => {
    await channel.assertExchange(sourceExchange, "direct", { durable: true });
    await channel.assertExchange(config_1.ORDER_RETRY_EXCHANGE, "direct", {
        durable: true,
    });
    await channel.assertExchange(config_1.ORDER_DLX, "direct", { durable: true });
    await channel.assertQueue(queue, { durable: true });
    await channel.bindQueue(queue, sourceExchange, routingKey);
    await channel.assertQueue(`${queue}.retry`, {
        durable: true,
        arguments: {
            "x-message-ttl": config_1.QUEUE_RETRY_DELAY_MS,
            "x-dead-letter-exchange": sourceExchange,
            "x-dead-letter-routing-key": routingKey,
        },
    });
    await channel.bindQueue(`${queue}.retry`, config_1.ORDER_RETRY_EXCHANGE, routingKey);
    await channel.assertQueue(`${queue}.dlq`, { durable: true });
    await channel.bindQueue(`${queue}.dlq`, config_1.ORDER_DLX, routingKey);
};
const sendToRetryOrDlq = async (channel, msg, routingKey) => {
    const retryCount = Number(msg.properties.headers?.[retryHeader] || 0);
    const headers = {
        ...msg.properties.headers,
        [retryHeader]: retryCount + 1,
    };
    const targetExchange = retryCount >= config_1.QUEUE_MAX_RETRIES ? config_1.ORDER_DLX : config_1.ORDER_RETRY_EXCHANGE;
    channel.publish(targetExchange, routingKey, msg.content, {
        contentType: msg.properties.contentType,
        deliveryMode: 2,
        headers,
        messageId: msg.properties.messageId,
        timestamp: Math.floor(Date.now() / 1000),
    });
    await channel.waitForConfirms();
};
const activeConnections = new Set();
let shuttingDown = false;
const closeRabbitConsumers = async () => {
    shuttingDown = true;
    await Promise.all(Array.from(activeConnections).map((conn) => conn.close().catch(() => undefined)));
    activeConnections.clear();
};
exports.closeRabbitConsumers = closeRabbitConsumers;
const receiveFromQueue = async (queue, routingKey, sourceExchange, callback, attempt = 0) => {
    if (shuttingDown) {
        return;
    }
    let connection;
    let channel;
    try {
        connection = await amqplib_1.default.connect(config_1.QUEUE_URL);
        activeConnections.add(connection);
        channel = await connection.createConfirmChannel();
    }
    catch (error) {
        if (shuttingDown)
            return;
        const delayMs = Math.min(30000, 1000 * 2 ** Math.min(attempt, 5));
        console.error(`RabbitMQ connect failed for ${queue}, retrying in ${delayMs}ms`, error);
        setTimeout(() => {
            void (0, exports.receiveFromQueue)(queue, routingKey, sourceExchange, callback, attempt + 1);
        }, delayMs).unref();
        return;
    }
    let reconnecting = false;
    const scheduleReconnect = () => {
        if (shuttingDown || reconnecting)
            return;
        reconnecting = true;
        activeConnections.delete(connection);
        setTimeout(() => {
            void (0, exports.receiveFromQueue)(queue, routingKey, sourceExchange, callback, 1);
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
        }
        catch (error) {
            console.error(`Failed to process RabbitMQ message: ${routingKey}`, error);
            try {
                await sendToRetryOrDlq(channel, msg, routingKey);
                channel.ack(msg);
            }
            catch (retryError) {
                console.error("Failed to publish retry/DLQ message", retryError);
                channel.nack(msg, false, true);
            }
        }
    });
};
exports.receiveFromQueue = receiveFromQueue;
//# sourceMappingURL=rabbitmq.js.map