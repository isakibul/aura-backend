"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertProductionGatewayConfig = exports.INTERNAL_GATEWAY_SECRET = exports.REQUEST_TIMEOUT_MS = exports.GATEWAY_ORIGIN = exports.AUTH_SERVICE_URL = exports.resolveServiceUrl = void 0;
const DEFAULT_LOCAL_SECRET = "local_internal_gateway_secret";
const UNSAFE_SECRET_MARKERS = ["local_", "local-dev", "change_me", "replace-with"];
const getEnvUrl = (name) => {
    const key = `${name.toUpperCase()}_SERVICE_URL`;
    return process.env[key];
};
const resolveServiceUrl = (name, fallback) => {
    return getEnvUrl(name) || fallback;
};
exports.resolveServiceUrl = resolveServiceUrl;
exports.AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || "http://localhost:4003";
exports.GATEWAY_ORIGIN = process.env.GATEWAY_ORIGIN || "http://localhost:8081";
exports.REQUEST_TIMEOUT_MS = process.env.REQUEST_TIMEOUT_MS
    ? Number(process.env.REQUEST_TIMEOUT_MS)
    : 5000;
exports.INTERNAL_GATEWAY_SECRET = process.env.INTERNAL_GATEWAY_SECRET || DEFAULT_LOCAL_SECRET;
const assertProductionGatewayConfig = () => {
    if (process.env.NODE_ENV !== "production") {
        return;
    }
    const secret = process.env.INTERNAL_GATEWAY_SECRET || "";
    if (!secret ||
        UNSAFE_SECRET_MARKERS.some((marker) => secret.toLowerCase().includes(marker))) {
        throw new Error("API Gateway has an unsafe or missing INTERNAL_GATEWAY_SECRET in production");
    }
};
exports.assertProductionGatewayConfig = assertProductionGatewayConfig;
//# sourceMappingURL=env.js.map