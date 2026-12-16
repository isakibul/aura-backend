"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const env_1 = require("./env");
const auth = async (req, res, next) => {
    const authorization = req.headers["authorization"];
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    try {
        const requestId = Array.isArray(req.headers["x-request-id"])
            ? req.headers["x-request-id"][0]
            : req.headers["x-request-id"];
        const { data } = await axios_1.default.post(`${env_1.AUTH_SERVICE_URL}/auth/verify-token`, {
            accessToken: token,
        }, {
            timeout: env_1.REQUEST_TIMEOUT_MS,
            headers: {
                "x-internal-gateway-secret": env_1.INTERNAL_GATEWAY_SECRET,
                "x-forwarded-for": req.ip,
                "user-agent": req.headers["user-agent"],
                ...(requestId ? { "x-request-id": requestId } : {}),
            },
        });
        res.locals.user = {
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
            role: data.user.role,
        };
        next();
    }
    catch (error) {
        if (axios_1.default.isAxiosError(error)) {
            console.error("Auth middleware error:", error.response?.data || error.message);
            if (!error.response || error.response.status >= 500) {
                return res
                    .status(503)
                    .json({ message: "Authentication service unavailable" });
            }
        }
        else {
            console.error("Auth middleware error:", error);
        }
        return res.status(401).json({ message: "Unauthorized" });
    }
};
const middlewares = { auth };
exports.default = middlewares;
//# sourceMappingURL=middlewares.js.map