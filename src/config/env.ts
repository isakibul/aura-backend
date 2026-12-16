export const isProduction = () => process.env.NODE_ENV === "production";

export const parseInteger = (
  value: string | undefined,
  fallback: number,
): number => {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

export const assertRequiredEnv = (serviceName: string, keys: string[]) => {
  if (process.env.NODE_ENV === "test") {
    return;
  }

  const missing = keys.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `[${serviceName}] Missing required environment variables: ${missing.join(", ")}`,
    );
  }
};

export const assertProductionSecrets = (
  serviceName: string,
  keys: string[],
) => {
  if (!isProduction()) {
    return;
  }

  const weakValues = new Set([
    "",
    "super_secret_key",
    "change-me",
    "secret",
    "dev-local-jwt-secret-change-in-production",
  ]);

  const invalid = keys.filter((key) => {
    const val = process.env[key]?.trim() || "";
    return weakValues.has(val) || val.length < 16;
  });

  if (invalid.length > 0) {
    throw new Error(
      `[${serviceName}] Production requires strong secrets (>=16 chars) for: ${invalid.join(", ")}`,
    );
  }
};
