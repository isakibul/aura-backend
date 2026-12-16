import { createLogger } from "@/lib/logger";
import { createApp } from "@/app";
import { PORT, SERVICE_NAME } from "@/config";
import { closeMailer } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { closeRabbitConsumers } from "@/lib/rabbitmq";
import { closeRedis } from "@/lib/redis";
import "@/receiver";

const app = createApp();
const logger = createLogger(SERVICE_NAME);

const server = app.listen(PORT, () => {
  logger.info("service_started", { port: PORT });
});

const shutdown = (signal: string) => {
  logger.info("service_shutting_down", { signal });
  server.close(async () => {
    closeMailer();
    await Promise.allSettled([
      closeRabbitConsumers(),
      closeRedis(),
      prisma.$disconnect(),
    ]);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
