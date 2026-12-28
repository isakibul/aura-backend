import dotenv from "dotenv";
import {
  assertProductionSecrets,
  assertRequiredEnv,
  parseInteger,
} from "./env";

dotenv.config({ path: ".env" });

export const SERVICE_NAME = process.env.SERVICE_NAME || "next-gear-backend";
export const PORT = parseInteger(process.env.PORT, 8081);
export const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";
export const RATE_LIMIT_MAX = parseInteger(process.env.RATE_LIMIT_MAX, 500);

assertRequiredEnv(SERVICE_NAME, ["DATABASE_URL"]);
assertProductionSecrets(SERVICE_NAME, ["JWT_SECRET"]);

// Admin seed
export const ADMIN_NAME = process.env.ADMIN_NAME || "Admin";
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

// Redis & Cart
export const REDIS_URL = process.env.REDIS_URL || "";
export const REDIS_HOST = process.env.REDIS_HOST || "localhost";
export const REDIS_PORT = parseInteger(process.env.REDIS_PORT, 6379);
export const CART_TTL = parseInteger(process.env.CART_TTL, 900);

// SMTP / Email
export const SMTP_HOST = process.env.SMTP_HOST || "localhost";
export const SMTP_PORT = parseInteger(process.env.SMTP_PORT, 1026);
export const SMTP_USER = process.env.SMTP_USER || "";
export const SMTP_PASS = process.env.SMTP_PASS || "";
export const SMTP_SECURE = process.env.SMTP_SECURE === "true";
export const DEFAULT_EMAIL_SENDER =
  process.env.DEFAULT_EMAIL_SENDER || "no-reply@nextgear.shop";

// MinIO / S3
export const MINIO_ENDPOINT =
  process.env.MINIO_ENDPOINT || "http://localhost:9100";
export const MINIO_PUBLIC_URL = process.env.MINIO_PUBLIC_URL || MINIO_ENDPOINT;
export const MINIO_ACCESS_KEY = process.env.MINIO_ACCESS_KEY || "minioadmin";
export const MINIO_SECRET_KEY = process.env.MINIO_SECRET_KEY || "minioadmin";
export const MINIO_BUCKET = process.env.MINIO_BUCKET || "product-images";

// AI Shopping Assistant (optional free Gemini API key; falls back to local engine if unset)
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
