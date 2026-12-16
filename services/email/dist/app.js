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
const rabbitmq_1 = require("./lib/rabbitmq");
const redis_1 = require("./lib/redis");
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
            redis: "up",
            rabbitmq: "up",
        };
        await prisma_1.prisma.$queryRaw `SELECT 1`.catch(() => {
            checks.database = "down";
        });
        await (0, redis_1.pingRedis)().catch(() => {
            checks.redis = "down";
        });
        await (0, rabbitmq_1.assertRabbitConnection)().catch(() => {
            checks.rabbitmq = "down";
        });
        const healthy = Object.values(checks).every((status) => status === "up");
        return res.status(healthy ? 200 : 503).json({
            status: healthy ? "up" : "degraded",
            service: "email",
            checks,
        });
    };
    app.get("/health", healthHandler);
    app.get("/emails/health", healthHandler);
    app.use(internalOnly_1.internalOnly);
    app.post("/emails/send", controllers_1.sendEmail);
    app.get("/emails", controllers_1.getMails);
    app.use(http_1.notFoundHandler);
    app.use((0, http_1.createErrorHandler)({ logger }));
    return app;
};
exports.createApp = createApp;
//# sourceMappingURL=app.js.map