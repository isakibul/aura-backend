"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.INTERNAL_GATEWAY_SECRET = exports.ORDER_EXCHANGE = exports.QUEUE_URL = exports.PRODUCT_SERVICE = exports.EMAIL_SERVICE = exports.CART_SERVICE = exports.SERVICE_NAME = exports.PORT = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const env_1 = require("./env");
dotenv_1.default.config({ path: ".env" });
exports.PORT = (0, env_1.parseInteger)(process.env.PORT, 4007);
exports.SERVICE_NAME = process.env.SERVICE_NAME || "Order-Service";
(0, env_1.assertRequiredEnv)(exports.SERVICE_NAME, ["DATABASE_URL"]);
(0, env_1.assertProductionSecrets)(exports.SERVICE_NAME, ["INTERNAL_GATEWAY_SECRET"]);
exports.CART_SERVICE = process.env.CART_SERVICE_URL || "http://localhost:4006";
exports.EMAIL_SERVICE = process.env.EMAIL_SERVICE_URL || "http://localhost:4005";
exports.PRODUCT_SERVICE = process.env.PRODUCT_SERVICE_URL || "http://localhost:4001";
exports.QUEUE_URL = process.env.QUEUE_URL || "amqp://localhost";
exports.ORDER_EXCHANGE = process.env.ORDER_EXCHANGE || "order.events";
exports.INTERNAL_GATEWAY_SECRET = process.env.INTERNAL_GATEWAY_SECRET || "local_internal_gateway_secret";
//# sourceMappingURL=index.js.map