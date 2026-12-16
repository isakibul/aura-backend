"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QUEUE_MAX_RETRIES = exports.QUEUE_RETRY_DELAY_MS = exports.ORDER_DLX = exports.ORDER_RETRY_EXCHANGE = exports.ORDER_EXCHANGE = exports.QUEUE_URL = exports.INTERNAL_GATEWAY_SECRET = exports.INVENTORY_SERVICE_URL = exports.CART_TTL = exports.REDIS_HOST = exports.REDIS_PORT = exports.REDIS_URL = exports.SERVICE_NAME = exports.PORT = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const env_1 = require("./env");
dotenv_1.default.config({ path: ".env" });
exports.PORT = (0, env_1.parseInteger)(process.env.PORT, 4006);
exports.SERVICE_NAME = process.env.SERVICE_NAME || "Cart-Service";
(0, env_1.assertProductionSecrets)(exports.SERVICE_NAME, ["INTERNAL_GATEWAY_SECRET"]);
exports.REDIS_URL = process.env.REDIS_URL || "";
exports.REDIS_PORT = (0, env_1.parseInteger)(process.env.REDIS_PORT, 6379);
exports.REDIS_HOST = process.env.REDIS_HOST || "localhost";
exports.CART_TTL = (0, env_1.parseInteger)(process.env.CART_TTL, 900);
exports.INVENTORY_SERVICE_URL = process.env.INVENTORY_SERVICE_URL || "http://localhost:4002";
exports.INTERNAL_GATEWAY_SECRET = process.env.INTERNAL_GATEWAY_SECRET || "local_internal_gateway_secret";
exports.QUEUE_URL = process.env.QUEUE_URL || "amqp://localhost";
exports.ORDER_EXCHANGE = process.env.ORDER_EXCHANGE || "order.events";
exports.ORDER_RETRY_EXCHANGE = process.env.ORDER_RETRY_EXCHANGE || "order.events.retry";
exports.ORDER_DLX = process.env.ORDER_DLX || "order.events.dlx";
exports.QUEUE_RETRY_DELAY_MS = (0, env_1.parseInteger)(process.env.QUEUE_RETRY_DELAY_MS, 5000);
exports.QUEUE_MAX_RETRIES = (0, env_1.parseInteger)(process.env.QUEUE_MAX_RETRIES, 3);
//# sourceMappingURL=index.js.map