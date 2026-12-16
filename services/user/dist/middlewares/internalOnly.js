"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.internalOnly = exports.createInternalOnlyMiddleware = void 0;
const config_1 = require("../config");
const DEFAULT_FALLBACK_SECRET = "local_internal_gateway_secret";
const createInternalOnlyMiddleware = ({ secret, allowPaths = ["/health"], fallbackSecret = DEFAULT_FALLBACK_SECRET, }) => {
    return (req, res, next) => {
        if (allowPaths.includes(req.path)) {
            return next();
        }
        if (process.env.NODE_ENV === "production" && secret === fallbackSecret) {
            return res
                .status(500)
                .json({ message: "Internal secret is not configured" });
        }
        if (req.headers["x-internal-gateway-secret"] !== secret) {
            return res.status(403).json({ message: "Forbidden" });
        }
        return next();
    };
};
exports.createInternalOnlyMiddleware = createInternalOnlyMiddleware;
exports.internalOnly = (0, exports.createInternalOnlyMiddleware)({
    secret: config_1.INTERNAL_GATEWAY_SECRET,
});
//# sourceMappingURL=internalOnly.js.map