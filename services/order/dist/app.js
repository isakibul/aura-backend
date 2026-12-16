"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = void 0;
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const logger_1 = require("./lib/logger");
const http_1 = require("./middlewares/http");
const config_1 = require("./config");
const controllers_1 = require("./controllers");
const queue_1 = require("./lib/queue");
const prisma_1 = require("./lib/prisma");
const internalOnly_1 = require("./middlewares/internalOnly");
const createApp = () => {
    const app = (0, express_1.default)();
    const logger = (0, logger_1.createLogger)(config_1.SERVICE_NAME);
    app.use((0, cors_1.default)());
    app.use((0, http_1.createRequestContext)({ logger }));
    app.use((0, http_1.createHttpLogger)({ logger }));
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    const healthHandler = async (_req, res) => {
        const checks = {
            app: "up",
            database: "up",
            rabbitmq: "up",
        };
        await prisma_1.prisma.$queryRaw `SELECT 1`.catch(() => {
            checks.database = "down";
        });
        await (0, queue_1.assertQueueConnection)().catch(() => {
            checks.rabbitmq = "down";
        });
        const healthy = Object.values(checks).every((status) => status === "up");
        return res.status(healthy ? 200 : 503).json({
            status: healthy ? "up" : "degraded",
            service: "order",
            checks,
        });
    };
    app.get("/health", healthHandler);
    app.get("/orders/health", healthHandler);
    app.use(internalOnly_1.internalOnly);
    app.post("/orders/checkout", controllers_1.checkout);
    app.patch("/orders/:id/cancel", controllers_1.cancelOrder);
    app.patch("/orders/:id/status", controllers_1.updateOrderStatus);
    app.get("/orders/:id", controllers_1.getOrderById);
    app.get("/orders", controllers_1.getOrders);
    app.use(http_1.notFoundHandler);
    app.use((0, http_1.createErrorHandler)({ logger }));
    return app;
};
exports.createApp = createApp;
//# sourceMappingURL=app.js.map