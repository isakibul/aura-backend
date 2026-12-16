"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTrustedInternalService = exports.isAdmin = exports.getAuthenticatedUser = void 0;
const getHeader = (req, name) => {
    const value = req.headers[name];
    return Array.isArray(value) ? value[0] : value;
};
const getAuthenticatedUser = (req) => {
    const id = getHeader(req, "x-user-id");
    const email = getHeader(req, "x-user-email");
    const name = getHeader(req, "x-user-name");
    const role = getHeader(req, "x-user-role") || "USER";
    if (!id || !email || !name) {
        return null;
    }
    return { id, email, name, role };
};
exports.getAuthenticatedUser = getAuthenticatedUser;
const isAdmin = (user) => user.role === "ADMIN";
exports.isAdmin = isAdmin;
const getTrustedInternalService = (req) => {
    const serviceName = getHeader(req, "x-internal-service");
    return typeof serviceName === "string" ? serviceName : null;
};
exports.getTrustedInternalService = getTrustedInternalService;
//# sourceMappingURL=auth.js.map