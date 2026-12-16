import { createLogger } from "@/lib/logger";
import { createApp } from "@/app";
import { PORT, SERVICE_NAME } from "@/config";
import { prisma } from "@/lib/prisma";

const app = createApp();
const logger = createLogger(SERVICE_NAME);

const server = app.listen(PORT, () => {
  logger.info("service_started", { port: PORT });
});

const shutdown = (signal: string) => {
  logger.info("service_shutting_down", { signal });
  server.close(async () => {
    await prisma.$disconnect().catch(() => undefined);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
