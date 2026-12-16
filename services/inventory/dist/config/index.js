"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.INTERNAL_GATEWAY_SECRET = exports.SERVICE_NAME = exports.PORT = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const env_1 = require("./env");
dotenv_1.default.config({ path: ".env" });
exports.PORT = (0, env_1.parseInteger)(process.env.PORT, 4002);
exports.SERVICE_NAME = process.env.SERVICE_NAME || "Inventory-Service";
(0, env_1.assertRequiredEnv)(exports.SERVICE_NAME, ["DATABASE_URL"]);
(0, env_1.assertProductionSecrets)(exports.SERVICE_NAME, ["INTERNAL_GATEWAY_SECRET"]);
exports.INTERNAL_GATEWAY_SECRET = process.env.INTERNAL_GATEWAY_SECRET || "local_internal_gateway_secret";
//# sourceMappingURL=index.js.map