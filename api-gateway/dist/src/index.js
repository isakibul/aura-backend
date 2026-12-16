"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const crypto_1 = require("crypto");
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const env_1 = require("./env");
const utils_1 = require("./utils");
(0, env_1.assertProductionGatewayConfig)();
const app = (0, express_1.default)();
app.set("trust proxy", 1);
/**
 * Security middleware
 */
app.use((0, cors_1.default)({
    origin: process.env.CORS_ORIGIN || "*",
    exposedHeaders: ["x-cart-session-id", "x-request-id"],
}));
app.use((0, helmet_1.default)());
/**
 * Request ID propagation
 */
app.use((req, res, next) => {
    const incoming = req.headers["x-request-id"];
    const requestId = typeof incoming === "string" && incoming.trim() ? incoming : (0, crypto_1.randomUUID)();
    req.headers["x-request-id"] = requestId;
    res.setHeader("x-request-id", requestId);
    next();
});
/**
 * Rate limiting middleware
 */
const limiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 500,
    handler: (_req, res) => {
        res
            .status(429)
            .json({ message: "Too many requests, please try again later." });
    },
});
app.use("/api", limiter);
app.use((0, morgan_1.default)("dev"));
app.use(express_1.default.json({ limit: "8mb" }));
/**
 * Routes
 */
(0, utils_1.configureRoutes)(app);
/**
 * Health check endpoint
 */
app.get("/health", (_req, res) => {
    res.json({ message: "API Gateway is running" });
});
/**
 * 404 handler
 */
app.use((_req, res) => {
    res.status(404).json({ message: "Not Found" });
});
/**
 * Error handler
 */
app.use((err, _req, res, _next) => {
    console.error(err.stack);
    res.status(500).json({ message: "Internal Server Error" });
});
const PORT = process.env.PORT || 8081;
const server = app.listen(PORT, () => {
    console.log(`API Gateway is running on port ${PORT}`);
});
const shutdown = (signal) => {
    console.log(`API Gateway received ${signal}, shutting down...`);
    server.close(() => {
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
//# sourceMappingURL=index.js.map