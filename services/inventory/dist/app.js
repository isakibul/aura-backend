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
        };
        await prisma_1.prisma.$queryRaw `SELECT 1`.catch(() => {
            checks.database = "down";
        });
        const healthy = Object.values(checks).every((status) => status === "up");
        return res.status(healthy ? 200 : 503).json({
            status: healthy ? "up" : "degraded",
            service: "inventory",
            checks,
        });
    };
    app.get("/health", healthHandler);
    app.get("/inventories/health", healthHandler);
    app.use(internalOnly_1.internalOnly);
    app.put("/inventories/:id", controllers_1.updateInventory);
    app.get("/inventories/:id", controllers_1.getInventoryById);
    app.get("/inventories/:id/details", controllers_1.getInventoryDetails);
    app.post("/inventories", controllers_1.createInventory);
    app.use(http_1.notFoundHandler);
    app.use((0, http_1.createErrorHandler)({ logger }));
    return app;
};
exports.createApp = createApp;
//# sourceMappingURL=app.js.map