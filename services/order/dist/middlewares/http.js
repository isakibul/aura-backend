"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createErrorHandler = exports.notFoundHandler = exports.createHttpLogger = exports.createRequestContext = exports.requestIdHeader = void 0;
const crypto_1 = require("crypto");
const httpError_1 = require("../errors/httpError");
exports.requestIdHeader = "x-request-id";
const createRequestContext = ({ logger, } = {}) => {
    return (req, res, next) => {
        const incomingRequestId = req.headers[exports.requestIdHeader];
        const requestId = typeof incomingRequestId === "string" && incomingRequestId.trim()
            ? incomingRequestId
            : (0, crypto_1.randomUUID)();
        req.requestId = requestId;
        res.setHeader(exports.requestIdHeader, requestId);
        if (logger) {
            req.log = logger;
        }
        next();
    };
};
exports.createRequestContext = createRequestContext;
const createHttpLogger = ({ logger, }) => {
    return (req, res, next) => {
        const startedAt = process.hrtime.bigint();
        res.on("finish", () => {
            const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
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
exports.createHttpLogger = createHttpLogger;
const notFoundHandler = (req, res) => {
    res.status(404).json({
        error: {
            code: "NOT_FOUND",
            message: "Not Found",
            requestId: req.requestId,
        },
    });
};
exports.notFoundHandler = notFoundHandler;
const createErrorHandler = ({ logger, }) => {
    return (err, req, res, _next) => {
        const isHttpError = err instanceof httpError_1.HttpError && Number.isInteger(err.statusCode);
        const statusCode = isHttpError ? err.statusCode : 500;
        const exposeMessage = statusCode < 500;
        const errorObj = err instanceof Error ? err : new Error(String(err));
        const message = exposeMessage ? errorObj.message : "Internal Server Error";
        const errWithCode = err;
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
                code: errWithCode?.code ||
                    (statusCode === 500 ? "INTERNAL_ERROR" : "HTTP_ERROR"),
                message,
                details: exposeMessage ? errWithCode?.details : undefined,
                requestId: req.requestId,
            },
        });
    };
};
exports.createErrorHandler = createErrorHandler;
//# sourceMappingURL=http.js.map