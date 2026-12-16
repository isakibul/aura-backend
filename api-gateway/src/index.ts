import "dotenv/config";
import { randomUUID } from "crypto";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { assertProductionGatewayConfig } from "./env";
import { configureRoutes } from "./utils";

assertProductionGatewayConfig();

const app = express();
app.set("trust proxy", 1);

/**
 * Security middleware
 */
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    exposedHeaders: ["x-cart-session-id", "x-request-id"],
  }),
);
app.use(helmet());

/**
 * Request ID propagation
 */
app.use((req, res, next) => {
  const incoming = req.headers["x-request-id"];
  const requestId =
    typeof incoming === "string" && incoming.trim() ? incoming : randomUUID();
  req.headers["x-request-id"] = requestId;
  res.setHeader("x-request-id", requestId);
  next();
});

/**
 * Rate limiting middleware
 */
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 500,
  handler: (_req, res) => {
    res
      .status(429)
      .json({ message: "Too many requests, please try again later." });
  },
});

app.use("/api", limiter);

app.use(morgan("dev"));

app.use(express.json({ limit: "8mb" }));

/**
 * Routes
 */
configureRoutes(app);

/**
 * Health check endpoint
 */
app.get("/health", (_req, res) => {
  res.json({ message: "API Gateway is running" });
});

/**
 * 404 handler
 */
app.use((_req, res) => {
  res.status(404).json({ message: "Not Found" });
});

/**
 * Error handler
 */
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err.stack);
    res.status(500).json({ message: "Internal Server Error" });
  },
);

const PORT = process.env.PORT || 8081;
const server = app.listen(PORT, () => {
  console.log(`API Gateway is running on port ${PORT}`);
});

const shutdown = (signal: string) => {
  console.log(`API Gateway received ${signal}, shutting down...`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
