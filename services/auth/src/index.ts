import { createLogger } from "@/lib/logger";
import { createApp } from "@/app";
import { PORT, SERVICE_NAME } from "@/config";
import { prisma } from "@/lib/prisma";
import { closeQueue } from "@/lib/queue";
import { closeRedis } from "@/lib/redis";
import { seedAdminUser } from "@/services/seedAdmin.service";

const app = createApp();
const logger = createLogger(SERVICE_NAME);

const server = app.listen(PORT, () => {
  logger.info("service_started", { port: PORT });
  void seedAdminUser({ logger }).catch((error) => {
    logger.error("admin_seed_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  });
});

const shutdown = (signal: string) => {
  logger.info("service_shutting_down", { signal });
  server.close(async () => {
    await Promise.allSettled([
      closeQueue(),
      closeRedis(),
      prisma.$disconnect(),
    ]);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
