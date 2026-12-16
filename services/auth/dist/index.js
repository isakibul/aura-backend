"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = require("./lib/logger");
const app_1 = require("./app");
const config_1 = require("./config");
const prisma_1 = require("./lib/prisma");
const queue_1 = require("./lib/queue");
const redis_1 = require("./lib/redis");
const seedAdmin_service_1 = require("./services/seedAdmin.service");
const app = (0, app_1.createApp)();
const logger = (0, logger_1.createLogger)(config_1.SERVICE_NAME);
const server = app.listen(config_1.PORT, () => {
    logger.info("service_started", { port: config_1.PORT });
    void (0, seedAdmin_service_1.seedAdminUser)({ logger }).catch((error) => {
        logger.error("admin_seed_failed", {
            error: error instanceof Error ? error.message : String(error),
        });
    });
});
const shutdown = (signal) => {
    logger.info("service_shutting_down", { signal });
    server.close(async () => {
        await Promise.allSettled([
            (0, queue_1.closeQueue)(),
            (0, redis_1.closeRedis)(),
            prisma_1.prisma.$disconnect(),
        ]);
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
//# sourceMappingURL=index.js.map