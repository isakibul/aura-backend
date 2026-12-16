"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_schema_1 = require("../schemas/auth.schema");
const token_service_1 = require("../services/token.service");
const logout = async (req, res, next) => {
    try {
        const parsedBody = auth_schema_1.RefreshTokenSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        await (0, token_service_1.revokeRefreshToken)(parsedBody.data.refreshToken);
        return res.status(200).json({ message: "Logged out successfully" });
    }
    catch (error) {
        next(error);
    }
};
exports.default = logout;
//# sourceMappingURL=logout.js.map