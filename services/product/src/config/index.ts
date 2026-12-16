import dotenv from "dotenv";
import {
  assertProductionSecrets,
  assertRequiredEnv,
  parseInteger,
} from "./env";

dotenv.config({ path: ".env" });

export const PORT = parseInteger(process.env.PORT, 4001);
export const SERVICE_NAME = process.env.SERVICE_NAME || "Product-Service";

assertRequiredEnv(SERVICE_NAME, ["DATABASE_URL"]);
assertProductionSecrets(SERVICE_NAME, ["INTERNAL_GATEWAY_SECRET"]);

export const INVENTORY_URL =
  process.env.INVENTORY_SERVICE_URL || "http://localhost:4002";

export const INTERNAL_GATEWAY_SECRET =
  process.env.INTERNAL_GATEWAY_SECRET || "local_internal_gateway_secret";

export const MINIO_ENDPOINT =
  process.env.MINIO_ENDPOINT || "http://localhost:9100";
export const MINIO_PUBLIC_URL =
  process.env.MINIO_PUBLIC_URL || MINIO_ENDPOINT;
export const MINIO_ACCESS_KEY = process.env.MINIO_ACCESS_KEY || "minioadmin";
export const MINIO_SECRET_KEY = process.env.MINIO_SECRET_KEY || "minioadmin";
export const MINIO_BUCKET = process.env.MINIO_BUCKET || "products";
