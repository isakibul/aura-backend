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
    app.use(express_1.default.json({ limit: "8mb" }));
    app.use(express_1.default.urlencoded({ extended: true, limit: "8mb" }));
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
            service: "product",
            checks,
        });
    };
    app.get("/health", healthHandler);
    app.get("/products/health", healthHandler);
    app.use(internalOnly_1.internalOnly);
    app.post("/products/upload-image", controllers_1.uploadProductImage);
    app.get("/products/:id", controllers_1.getProductDetails);
    app.put("/products/:id", controllers_1.updateProduct);
    app.delete("/products/:id", controllers_1.deleteProduct);
    app.get("/products", controllers_1.getProducts);
    app.post("/products", controllers_1.createProduct);
    app.use(http_1.notFoundHandler);
    app.use((0, http_1.createErrorHandler)({ logger }));
    return app;
};
exports.createApp = createApp;
//# sourceMappingURL=app.js.map