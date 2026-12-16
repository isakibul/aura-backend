export type LogMeta = Record<string, unknown>;

export type Logger = {
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
};

type LogLevel = "info" | "warn" | "error";

const writeLog = (
  level: LogLevel,
  serviceName: string,
  message: string,
  meta?: LogMeta,
) => {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    serviceName,
    message,
    ...(meta ? { meta } : {}),
  };

  const line = JSON.stringify(payload);

  if (level === "error") {
    console.error(line);
    return;
  }

  if (level === "warn") {
    console.warn(line);
    return;
  }

  console.log(line);
};

export const createLogger = (serviceName: string): Logger => ({
  info: (message, meta) => writeLog("info", serviceName, message, meta),
  warn: (message, meta) => writeLog("warn", serviceName, message, meta),
  error: (message, meta) => writeLog("error", serviceName, message, meta),
});
