"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeQueue = exports.assertQueueConnection = exports.ORDER_ROUTING_KEYS = void 0;
const amqplib_1 = __importDefault(require("amqplib"));
const config_1 = require("../config");
let connection = null;
let channel = null;
let channelPromise = null;
exports.ORDER_ROUTING_KEYS = {
    SEND_EMAIL: "email.order_confirmation.requested",
    CLEAR_CART: "cart.clear.requested",
};
const ORDER_QUEUES = [
    exports.ORDER_ROUTING_KEYS.SEND_EMAIL,
    exports.ORDER_ROUTING_KEYS.CLEAR_CART,
];
const assertQueueConnection = async () => {
    const activeConnection = await amqplib_1.default.connect(config_1.QUEUE_URL);
    await activeConnection.close();
};
exports.assertQueueConnection = assertQueueConnection;
const getChannel = async () => {
    if (channel) {
        return channel;
    }
    if (channelPromise) {
        return channelPromise;
    }
    channelPromise = (async () => {
        const conn = await amqplib_1.default.connect(config_1.QUEUE_URL);
        conn.on("error", (error) => {
            console.error("RabbitMQ connection error", error);
        });
        conn.on("close", () => {
            connection = null;
            channel = null;
            channelPromise = null;
        });
        const ch = await conn.createConfirmChannel();
        ch.on("error", (error) => {
            console.error("RabbitMQ channel error", error);
        });
        ch.on("close", () => {
            channel = null;
            channelPromise = null;
        });
        await ch.assertExchange(config_1.ORDER_EXCHANGE, "direct", { durable: true });
        await Promise.all(ORDER_QUEUES.map(async (queue) => {
            await ch.assertQueue(queue, { durable: true });
            await ch.bindQueue(queue, config_1.ORDER_EXCHANGE, queue);
        }));
        connection = conn;
        channel = ch;
        return ch;
    })().finally(() => {
        channelPromise = null;
    });
    return channelPromise;
};
const publishOrderEvent = async (routingKey, payload) => {
    const activeChannel = await getChannel();
    const message = Buffer.from(JSON.stringify(payload));
    activeChannel.publish(config_1.ORDER_EXCHANGE, routingKey, message, {
        contentType: "application/json",
        deliveryMode: 2,
        messageId: typeof payload === "object" && payload && "eventId" in payload
            ? String(payload.eventId)
            : undefined,
        timestamp: Math.floor(Date.now() / 1000),
    });
    await activeChannel.waitForConfirms();
    console.log(`Published RabbitMQ event: ${routingKey}`);
};
const closeQueue = async () => {
    await channel?.close().catch(() => undefined);
    await connection?.close().catch(() => undefined);
    channel = null;
    connection = null;
};
exports.closeQueue = closeQueue;
exports.default = publishOrderEvent;
//# sourceMappingURL=queue.js.map