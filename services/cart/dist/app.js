"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = void 0;
const amqplib_1 = __importDefault(require("amqplib"));
const express_1 = __importDefault(require("express"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const helmet_1 = __importDefault(require("helmet"));
const logger_1 = require("./lib/logger");
const http_1 = require("./middlewares/http");
const config_1 = require("./config");
const controllers_1 = require("./controllers");
const redis_1 = require("./lib/redis");
const internalOnly_1 = require("./middlewares/internalOnly");
const createApp = () => {
    const app = (0, express_1.default)();
    const logger = (0, logger_1.createLogger)(config_1.SERVICE_NAME);
    app.set("trust proxy", 1);
    app.use((0, helmet_1.default)());
    app.use((0, http_1.createRequestContext)({ logger }));
    app.use((0, http_1.createHttpLogger)({ logger }));
    app.use(express_1.default.json());
    const healthHandler = async (_req, res) => {
        const checks = {
            app: "up",
            redis: "up",
            rabbitmq: "up",
        };
        await (0, redis_1.pingRedis)().catch(() => {
            checks.redis = "down";
        });
        await amqplib_1.default
            .connect(config_1.QUEUE_URL)
            .then((connection) => connection.close())
            .catch(() => {
            checks.rabbitmq = "down";
        });
        const healthy = Object.values(checks).every((status) => status === "up");
        return res.status(healthy ? 200 : 503).json({
            status: healthy ? "up" : "degraded",
            service: "cart",
            checks,
        });
    };
    app.get("/health", healthHandler);
    app.get("/cart/health", healthHandler);
    app.use((0, express_rate_limit_1.default)({
        windowMs: 15 * 60 * 1000,
        max: Number(process.env.RATE_LIMIT_MAX) || 200,
        handler: (_req, res) => {
            res
                .status(429)
                .json({ message: "Too many requests, please try again later." });
        },
    }));
    app.use(internalOnly_1.internalOnly);
    app.post("/cart/add-to-cart", controllers_1.addToCart);
    app.get("/cart/me", controllers_1.getMyCart);
    app.patch("/cart/items/:productId", controllers_1.updateCartItem);
    app.delete("/cart/items/:productId", controllers_1.removeCartItem);
    app.delete("/cart", controllers_1.clearCart);
    app.get("/cart/clear", controllers_1.clearCart);
    app.use(http_1.notFoundHandler);
    app.use((0, http_1.createErrorHandler)({ logger }));
    return app;
};
exports.createApp = createApp;
//# sourceMappingURL=app.js.map