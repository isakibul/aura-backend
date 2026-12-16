"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = void 0;
const amqplib_1 = __importDefault(require("amqplib"));
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const logger_1 = require("./lib/logger");
const http_1 = require("./middlewares/http");
const config_1 = require("./config");
const controllers_1 = require("./controllers");
const internalOnly_1 = require("./middlewares/internalOnly");
const rateLimit_1 = require("./middlewares/rateLimit");
const prisma_1 = require("./lib/prisma");
const createApp = () => {
    const app = (0, express_1.default)();
    const logger = (0, logger_1.createLogger)(config_1.SERVICE_NAME);
    app.use((0, cors_1.default)());
    app.use((0, http_1.createRequestContext)({ logger }));
    app.use((0, http_1.createHttpLogger)({ logger }));
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    const loginLimiter = (0, rateLimit_1.createRateLimiter)({
        windowMs: 15 * 60 * 1000,
        max: 10,
        keyPrefix: "login",
    });
    const verificationLimiter = (0, rateLimit_1.createRateLimiter)({
        windowMs: 15 * 60 * 1000,
        max: 5,
        keyPrefix: "verification",
    });
    const healthHandler = async (_req, res) => {
        const checks = {
            app: "up",
            database: "up",
            rabbitmq: "up",
        };
        await prisma_1.prisma.$queryRaw `SELECT 1`.catch(() => {
            checks.database = "down";
        });
        await amqplib_1.default
            .connect(config_1.QUEUE_URL)
            .then((connection) => connection.close())
            .catch(() => {
            checks.rabbitmq = "down";
        });
        const healthy = Object.values(checks).every((status) => status === "up");
        res.status(healthy ? 200 : 503).json({
            status: healthy ? "up" : "degraded",
            service: "auth",
            checks,
        });
    };
    app.get("/health", healthHandler);
    app.get("/auth/health", healthHandler);
    app.use(internalOnly_1.internalOnly);
    app.post("/auth/register", controllers_1.register);
    app.post("/auth/login", loginLimiter, controllers_1.login);
    app.post("/auth/refresh-token", controllers_1.refreshToken);
    app.post("/auth/logout", controllers_1.logout);
    app.post("/auth/verify-token", controllers_1.verifyAccessToken);
    app.post("/auth/verify-email", verificationLimiter, controllers_1.verifyEmail);
    app.post("/auth/resend-verification", verificationLimiter, controllers_1.resendVerification);
    app.post("/auth/forgot-password", verificationLimiter, controllers_1.forgotPassword);
    app.post("/auth/reset-password", verificationLimiter, controllers_1.resetPassword);
    app.post("/auth/change-password", controllers_1.changePassword);
    app.get("/auth/users", controllers_1.listUsers);
    app.patch("/auth/users/:id", controllers_1.updateAuthUser);
    app.use(http_1.notFoundHandler);
    app.use((0, http_1.createErrorHandler)({ logger }));
    return app;
};
exports.createApp = createApp;
//# sourceMappingURL=app.js.map