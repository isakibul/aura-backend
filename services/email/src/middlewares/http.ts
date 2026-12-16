import { randomUUID } from "crypto";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { HttpError } from "@/errors/httpError";
import type { Logger } from "@/lib/logger";

declare module "express-serve-static-core" {
  interface Request {
    requestId?: string;
    log?: Logger;
  }
}

export const requestIdHeader = "x-request-id";

export const createRequestContext = ({
  logger,
}: { logger?: Logger } = {}): RequestHandler => {
  return (req, res, next) => {
    const incomingRequestId = req.headers[requestIdHeader];
    const requestId =
      typeof incomingRequestId === "string" && incomingRequestId.trim()
        ? incomingRequestId
        : randomUUID();

    req.requestId = requestId;
    res.setHeader(requestIdHeader, requestId);

    if (logger) {
      req.log = logger;
    }

    next();
  };
};

export const createHttpLogger = ({
  logger,
}: {
  logger: Logger;
}): RequestHandler => {
  return (req, res, next) => {
    const startedAt = process.hrtime.bigint();

    res.on("finish", () => {
      const durationMs =
        Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const level = res.statusCode >= 500 ? "error" : "info";

      logger[level]("http_request", {
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        requestId: req.requestId,
      });
    });

    next();
  };
};

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "Not Found",
      requestId: req.requestId,
    },
  });
};

export const createErrorHandler = ({
  logger,
}: {
  logger: Logger;
}): ErrorRequestHandler => {
  return (err: unknown, req, res, _next) => {
    const isHttpError =
      err instanceof HttpError && Number.isInteger(err.statusCode);
    const statusCode = isHttpError ? err.statusCode : 500;
    const exposeMessage = statusCode < 500;
    const errorObj = err instanceof Error ? err : new Error(String(err));
    const message = exposeMessage ? errorObj.message : "Internal Server Error";
    const errWithCode = err as { code?: string; details?: unknown };

    logger.error("request_error", {
      errorName: errorObj.name,
      errorMessage: errorObj.message,
      stack: process.env.NODE_ENV === "production" ? undefined : errorObj.stack,
      method: req.method,
      path: req.originalUrl || req.url,
      statusCode,
      requestId: req.requestId,
    });

    res.status(statusCode).json({
      error: {
        code:
          errWithCode?.code ||
          (statusCode === 500 ? "INTERNAL_ERROR" : "HTTP_ERROR"),
        message,
        details: exposeMessage ? errWithCode?.details : undefined,
        requestId: req.requestId,
      },
    });
  };
};
