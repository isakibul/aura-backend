const DEFAULT_LOCAL_SECRET_MARKERS = ["local_", "local-dev", "change_me"];

export const parseInteger = (
  value: string | undefined,
  fallback: number,
): number => {
  const parsed = value ? Number.parseInt(value, 10) : fallback;
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const assertRequiredEnv = (
  serviceName: string,
  names: string[],
): void => {
  const missing = names.filter((name) => !process.env[name]);

  if (missing.length > 0) {
    throw new Error(
      `${serviceName} is missing required environment variables: ${missing.join(", ")}`,
    );
  }
};

export const assertProductionSecrets = (
  serviceName: string,
  names: string[],
  localSecretMarkers: string[] = DEFAULT_LOCAL_SECRET_MARKERS,
): void => {
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  const unsafe = names.filter((name) => {
    const value = process.env[name];

    return (
      !value ||
      localSecretMarkers.some((marker) => value.toLowerCase().includes(marker))
    );
  });

  if (unsafe.length > 0) {
    throw new Error(
      `${serviceName} has unsafe production secrets: ${unsafe.join(", ")}`,
    );
  }
};
