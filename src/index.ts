import "dotenv/config";
import { createApp, logger } from "@/app";
import { PORT } from "@/config";
import { closeMailer } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { closeRedis } from "@/lib/redis";
import { seedAdminUser, seedDemoAdminUser } from "@/modules/auth/auth.service";
import {
  closeKeyExpiryListener,
  startKeyExpiryListener,
} from "@/modules/cart/cart.events";

const app = createApp();

startKeyExpiryListener();

const server = app.listen(PORT, () => {
  logger.info("server_started", { port: PORT });

  void seedAdminUser({ logger }).catch((error) => {
    logger.error("admin_seed_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  });

  void seedDemoAdminUser({ logger }).catch((error) => {
    logger.error("demo_admin_seed_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  });
});

let shuttingDown = false;

const shutdown = (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.info("server_shutdown_initiated", { signal });

  server.close(async () => {
    await Promise.allSettled([
      closeKeyExpiryListener(),
      closeRedis(),
      prisma.$disconnect(),
    ]);
    closeMailer();
    logger.info("server_shutdown_complete", { signal });
    process.exit(0);
  });

  setTimeout(() => {
    logger.error("server_shutdown_forced", { signal });
    process.exit(1);
  }, 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
