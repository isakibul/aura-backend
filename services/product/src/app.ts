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
import {
  createProduct,
  deleteProduct,
  getProductDetails,
  getProducts,
  updateProduct,
  uploadProductImage,
} from "@/controllers";
import { prisma } from "@/lib/prisma";
import { internalOnly } from "@/middlewares/internalOnly";

export const createApp = () => {
  const app = express();
  const logger = createLogger(SERVICE_NAME);

  app.use(cors());
  app.use(createRequestContext({ logger }));
  app.use(createHttpLogger({ logger }));
  app.use(express.json({ limit: "8mb" }));
  app.use(express.urlencoded({ extended: true, limit: "8mb" }));

  const healthHandler = async (_req: express.Request, res: express.Response) => {
    const checks = {
      app: "up",
      database: "up",
    };

    await prisma.$queryRaw`SELECT 1`.catch(() => {
      checks.database = "down";
    });

    const healthy = Object.values(checks).every((status) => status === "up");

    return res.status(healthy ? 200 : 503).json({
      status: healthy ? "up" : "degraded",
      service: "product",
      checks,
    });
  };

  app.get("/health", healthHandler);
  app.get("/products/health", healthHandler);

  app.use(internalOnly);

  app.post("/products/upload-image", uploadProductImage);
  app.get("/products/:id", getProductDetails);
  app.put("/products/:id", updateProduct);
  app.delete("/products/:id", deleteProduct);
  app.get("/products", getProducts);
  app.post("/products", createProduct);

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger }));

  return app;
};
