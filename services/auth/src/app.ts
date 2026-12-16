import amqp from "amqplib";
import cors from "cors";
import express from "express";
import { createLogger } from "@/lib/logger";
import {
  createErrorHandler,
  createHttpLogger,
  createRequestContext,
  notFoundHandler,
} from "@/middlewares/http";
import { QUEUE_URL, SERVICE_NAME } from "@/config";
import {
  changePassword,
  forgotPassword,
  listUsers,
  login,
  logout,
  refreshToken,
  register,
  resendVerification,
  resetPassword,
  updateAuthUser,
  verifyAccessToken,
  verifyEmail,
} from "@/controllers";
import { internalOnly } from "@/middlewares/internalOnly";
import { createRateLimiter } from "@/middlewares/rateLimit";
import { prisma } from "@/lib/prisma";

export const createApp = () => {
  const app = express();
  const logger = createLogger(SERVICE_NAME);

  app.use(cors());
  app.use(createRequestContext({ logger }));
  app.use(createHttpLogger({ logger }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    keyPrefix: "login",
  });
  const verificationLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    keyPrefix: "verification",
  });

  const healthHandler = async (_req: express.Request, res: express.Response) => {
    const checks = {
      app: "up",
      database: "up",
      rabbitmq: "up",
    };

    await prisma.$queryRaw`SELECT 1`.catch(() => {
      checks.database = "down";
    });

    await amqp
      .connect(QUEUE_URL)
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

  app.use(internalOnly);

  app.post("/auth/register", register);
  app.post("/auth/login", loginLimiter, login);
  app.post("/auth/refresh-token", refreshToken);
  app.post("/auth/logout", logout);
  app.post("/auth/verify-token", verifyAccessToken);
  app.post("/auth/verify-email", verificationLimiter, verifyEmail);
  app.post(
    "/auth/resend-verification",
    verificationLimiter,
    resendVerification,
  );
  app.post("/auth/forgot-password", verificationLimiter, forgotPassword);
  app.post("/auth/reset-password", verificationLimiter, resetPassword);
  app.post("/auth/change-password", changePassword);
  app.get("/auth/users", listUsers);
  app.patch("/auth/users/:id", updateAuthUser);

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger }));

  return app;
};
