"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.configureRoutes = exports.getMiddlewares = void 0;
const axios_1 = __importDefault(require("axios"));
const config_json_1 = __importDefault(require("./config.json"));
const env_1 = require("./env");
const middlewares_1 = __importDefault(require("./middlewares"));
const getHeader = (req, name) => {
    const value = req.headers[name];
    return Array.isArray(value) ? value[0] : value;
};
const getGatewayHeaders = (req, res) => {
    const headers = {
        origin: env_1.GATEWAY_ORIGIN,
        "x-internal-gateway-secret": env_1.INTERNAL_GATEWAY_SECRET,
    };
    const user = res.locals.user;
    const cartSessionId = getHeader(req, "x-cart-session-id");
    const userAgent = getHeader(req, "user-agent");
    const requestId = getHeader(req, "x-request-id");
    if (user) {
        headers["x-user-id"] = user.id;
        headers["x-user-email"] = user.email;
        headers["x-user-name"] = user.name;
        headers["x-user-role"] = user.role;
    }
    if (cartSessionId)
        headers["x-cart-session-id"] = cartSessionId;
    if (userAgent)
        headers["user-agent"] = userAgent;
    if (requestId)
        headers["x-request-id"] = requestId;
    return headers;
};
const createHandler = (hostname, path, method) => {
    return async (req, res) => {
        try {
            let url = `${hostname}${path}`;
            req.params &&
                Object.keys(req.params).forEach((param) => {
                    url = url.replace(`:${param}`, encodeURIComponent(String(req.params[param])));
                });
            const { data, headers, status } = await (0, axios_1.default)({
                method,
                url,
                data: req.body,
                params: req.query,
                headers: getGatewayHeaders(req, res),
                timeout: env_1.REQUEST_TIMEOUT_MS,
            });
            if (headers["x-cart-session-id"]) {
                res.setHeader("x-cart-session-id", headers["x-cart-session-id"]);
            }
            if (status === 204) {
                return res.status(204).end();
            }
            res.status(status).json(data);
        }
        catch (error) {
            if (axios_1.default.isAxiosError(error)) {
                const status = error.response?.status || 502;
                if (!error.response || status >= 500) {
                    return res.status(status).json({
                        message: error.response?.data?.message || "Upstream service unavailable",
                    });
                }
                return res.status(status).json({
                    message: error.response?.data?.message || "Request failed",
                    details: error.response?.data || null,
                });
            }
            else {
                return res.status(500).json({
                    message: "Internal Server Error",
                });
            }
        }
    };
};
const getMiddlewares = (names) => {
    return names.map((name) => {
        const middleware = middlewares_1.default[name];
        if (!middleware) {
            throw new Error(`Unknown middleware: ${name}`);
        }
        return middleware;
    });
};
exports.getMiddlewares = getMiddlewares;
const configureRoutes = (app) => {
    Object.entries(config_json_1.default.services).forEach(([name, service]) => {
        const hostname = (0, env_1.resolveServiceUrl)(name, service.url);
        service.routes.forEach((route) => {
            route.methods.forEach((method) => {
                const endpoint = `/api${route.path}`;
                const middleware = (0, exports.getMiddlewares)(route.middleware);
                const handler = createHandler(hostname, route.path, method);
                app[method](endpoint, ...middleware, handler);
            });
        });
    });
};
exports.configureRoutes = configureRoutes;
//# sourceMappingURL=utils.js.map