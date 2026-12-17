export type LogMeta = Record<string, unknown>;

export type Logger = {
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
};

type LogLevel = "info" | "warn" | "error";

const writeLog = (
  level: LogLevel,
  app: string,
  message: string,
  meta?: LogMeta,
) => {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    app,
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

export const createLogger = (app: string): Logger => ({
  info: (message, meta) => writeLog("info", app, message, meta),
  warn: (message, meta) => writeLog("warn", app, message, meta),
  error: (message, meta) => writeLog("error", app, message, meta),
});
