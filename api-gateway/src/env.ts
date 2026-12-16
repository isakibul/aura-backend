const DEFAULT_LOCAL_SECRET = "local_internal_gateway_secret";
const UNSAFE_SECRET_MARKERS = ["local_", "local-dev", "change_me", "replace-with"];

const getEnvUrl = (name: string) => {
  const key = `${name.toUpperCase()}_SERVICE_URL`;
  return process.env[key];
};

export const resolveServiceUrl = (name: string, fallback: string) => {
  return getEnvUrl(name) || fallback;
};

export const AUTH_SERVICE_URL =
  process.env.AUTH_SERVICE_URL || "http://localhost:4003";

export const GATEWAY_ORIGIN =
  process.env.GATEWAY_ORIGIN || "http://localhost:8081";

export const REQUEST_TIMEOUT_MS = process.env.REQUEST_TIMEOUT_MS
  ? Number(process.env.REQUEST_TIMEOUT_MS)
  : 5000;

export const INTERNAL_GATEWAY_SECRET =
  process.env.INTERNAL_GATEWAY_SECRET || DEFAULT_LOCAL_SECRET;

export const assertProductionGatewayConfig = () => {
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  const secret = process.env.INTERNAL_GATEWAY_SECRET || "";
  if (
    !secret ||
    UNSAFE_SECRET_MARKERS.some((marker) =>
      secret.toLowerCase().includes(marker),
    )
  ) {
    throw new Error(
      "API Gateway has an unsafe or missing INTERNAL_GATEWAY_SECRET in production",
    );
  }
};
