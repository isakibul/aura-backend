import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { CORS_ORIGIN, RATE_LIMIT_MAX, SERVICE_NAME } from "@/config";
import { createLogger } from "@/lib/logger";
import {
  createErrorHandler,
  createHttpLogger,
  createRequestContext,
  notFoundHandler,
} from "@/middlewares/http";
import { authRouter } from "@/modules/auth/auth.routes";
import { cartRouter } from "@/modules/cart/cart.routes";
import { emailRouter } from "@/modules/email/email.routes";
import { inventoryRouter } from "@/modules/inventory/inventory.routes";
import { orderRouter } from "@/modules/order/order.routes";
import { productRouter } from "@/modules/product/product.routes";
import { userRouter } from "@/modules/user/user.routes";

export const logger = createLogger(SERVICE_NAME);

export const createApp = () => {
  const app = express();
  app.set("trust proxy", 1);

  const corsOrigins =
    CORS_ORIGIN === "*"
      ? "*"
      : CORS_ORIGIN.split(",")
          .map((o) => o.trim())
          .filter(Boolean);

  app.use(
    cors({
      origin: corsOrigins,
      exposedHeaders: ["x-cart-session-id", "x-request-id"],
    }),
  );
  app.use(helmet());
  app.use(createRequestContext({ logger }));
  app.use(createHttpLogger({ logger }));

  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: RATE_LIMIT_MAX,
    handler: (_req, res) => {
      res
        .status(429)
        .json({ message: "Too many requests, please try again later." });
    },
  });

  app.use(express.json({ limit: "8mb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "UP", service: SERVICE_NAME });
  });

  app.use("/api", apiLimiter);
  app.use("/api", authRouter);
  app.use("/api", userRouter);
  app.use("/api", emailRouter);
  app.use("/api", productRouter);
  app.use("/api", inventoryRouter);
  app.use("/api", cartRouter);
  app.use("/api", orderRouter);

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger }));

  return app;
};
