"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ADMIN_PASSWORD = exports.ADMIN_EMAIL = exports.ADMIN_NAME = exports.EMAIL_EXCHANGE = exports.QUEUE_URL = exports.INTERNAL_GATEWAY_SECRET = exports.EMAIL_SERVICE = exports.USER_SERVICE = exports.SERVICE_NAME = exports.PORT = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const env_1 = require("./env");
dotenv_1.default.config({ path: ".env" });
exports.PORT = (0, env_1.parseInteger)(process.env.PORT, 4003);
exports.SERVICE_NAME = process.env.SERVICE_NAME || "Auth-Service";
(0, env_1.assertRequiredEnv)(exports.SERVICE_NAME, ["DATABASE_URL"]);
(0, env_1.assertProductionSecrets)(exports.SERVICE_NAME, [
    "JWT_SECRET",
    "INTERNAL_GATEWAY_SECRET",
]);
exports.USER_SERVICE = process.env.USER_SERVICE_URL || "http://localhost:4004";
exports.EMAIL_SERVICE = process.env.EMAIL_SERVICE_URL || "http://localhost:4005";
exports.INTERNAL_GATEWAY_SECRET = process.env.INTERNAL_GATEWAY_SECRET || "local_internal_gateway_secret";
exports.QUEUE_URL = process.env.QUEUE_URL || "amqp://localhost";
exports.EMAIL_EXCHANGE = process.env.EMAIL_EXCHANGE || "email.events";
exports.ADMIN_NAME = process.env.ADMIN_NAME?.trim() || "Admin";
exports.ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim() || "";
exports.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
//# sourceMappingURL=index.js.map