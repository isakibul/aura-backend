"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MINIO_BUCKET = exports.MINIO_SECRET_KEY = exports.MINIO_ACCESS_KEY = exports.MINIO_PUBLIC_URL = exports.MINIO_ENDPOINT = exports.INTERNAL_GATEWAY_SECRET = exports.INVENTORY_URL = exports.SERVICE_NAME = exports.PORT = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const env_1 = require("./env");
dotenv_1.default.config({ path: ".env" });
exports.PORT = (0, env_1.parseInteger)(process.env.PORT, 4001);
exports.SERVICE_NAME = process.env.SERVICE_NAME || "Product-Service";
(0, env_1.assertRequiredEnv)(exports.SERVICE_NAME, ["DATABASE_URL"]);
(0, env_1.assertProductionSecrets)(exports.SERVICE_NAME, ["INTERNAL_GATEWAY_SECRET"]);
exports.INVENTORY_URL = process.env.INVENTORY_SERVICE_URL || "http://localhost:4002";
exports.INTERNAL_GATEWAY_SECRET = process.env.INTERNAL_GATEWAY_SECRET || "local_internal_gateway_secret";
exports.MINIO_ENDPOINT = process.env.MINIO_ENDPOINT || "http://localhost:9100";
exports.MINIO_PUBLIC_URL = process.env.MINIO_PUBLIC_URL || exports.MINIO_ENDPOINT;
exports.MINIO_ACCESS_KEY = process.env.MINIO_ACCESS_KEY || "minioadmin";
exports.MINIO_SECRET_KEY = process.env.MINIO_SECRET_KEY || "minioadmin";
exports.MINIO_BUCKET = process.env.MINIO_BUCKET || "products";
//# sourceMappingURL=index.js.map