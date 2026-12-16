import "dotenv/config";
import { createApp, logger } from "@/app";
import { PORT, SERVICE_NAME } from "@/config";
import { closeMailer } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { closeRedis } from "@/lib/redis";
import { seedAdminUser } from "@/modules/auth/services/seedAdmin.service";
import {
  closeKeyExpiryListener,
  startKeyExpiryListener,
} from "@/modules/cart/events/onKeyExpires";

const app = createApp();

startKeyExpiryListener();

const server = app.listen(PORT, () => {
  logger.info("service_started", { service: SERVICE_NAME, port: PORT });

  void seedAdminUser({ logger }).catch((error) => {
    logger.error("admin_seed_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  });
});

let shuttingDown = false;

const shutdown = (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.info("service_shutdown_initiated", { signal });

  server.close(async () => {
    await Promise.allSettled([
      closeKeyExpiryListener(),
      closeRedis(),
      prisma.$disconnect(),
    ]);
    closeMailer();
    logger.info("service_shutdown_complete", { signal });
    process.exit(0);
  });

  setTimeout(() => {
    logger.error("service_shutdown_forced", { signal });
    process.exit(1);
  }, 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
