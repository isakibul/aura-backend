import cors from "cors";
import express from "express";
import { createLogger } from "@/lib/logger";
import {
  createErrorHandler,
  createHttpLogger,
  createRequestContext,
  notFoundHandler,
} from "@/middlewares/http";
import { SERVICE_NAME } from "@/config";
import { getMails, sendEmail } from "@/controllers";
import { assertRabbitConnection } from "@/lib/rabbitmq";
import { pingRedis } from "@/lib/redis";
import { prisma } from "@/lib/prisma";
import { internalOnly } from "@/middlewares/internalOnly";

export const createApp = () => {
  const app = express();
  const logger = createLogger(SERVICE_NAME);

  app.use(cors());
  app.use(createRequestContext({ logger }));
  app.use(createHttpLogger({ logger }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const healthHandler = async (_req: express.Request, res: express.Response) => {
    const checks = {
      app: "up",
      database: "up",
      redis: "up",
      rabbitmq: "up",
    };

    await prisma.$queryRaw`SELECT 1`.catch(() => {
      checks.database = "down";
    });

    await pingRedis().catch(() => {
      checks.redis = "down";
    });

    await assertRabbitConnection().catch(() => {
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

  app.use(internalOnly);

  app.post("/emails/send", sendEmail);
  app.get("/emails", getMails);

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger }));

  return app;
};
