"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../lib/prisma");
const auth_schema_1 = require("../schemas/auth.schema");
const token_service_1 = require("../services/token.service");
const refreshToken = async (req, res, next) => {
    try {
        const parsedBody = auth_schema_1.RefreshTokenSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        const tokenHash = (0, token_service_1.hashRefreshToken)(parsedBody.data.refreshToken);
        const now = new Date();
        const tokens = await prisma_1.prisma.$transaction(async (tx) => {
            const storedToken = await tx.refreshToken.findUnique({
                where: { tokenHash },
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            name: true,
                            role: true,
                            verified: true,
                            status: true,
                        },
                    },
                },
            });
            if (!storedToken ||
                storedToken.revokedAt ||
                storedToken.expiresAt.getTime() < now.getTime() ||
                !storedToken.user.verified ||
                storedToken.user.status !== "ACTIVE") {
                return null;
            }
            // Conditional revoke: prevents refresh-token reuse races.
            const revoke = await tx.refreshToken.updateMany({
                where: {
                    id: storedToken.id,
                    revokedAt: null,
                    expiresAt: { gt: now },
                },
                data: { revokedAt: now },
            });
            if (revoke.count !== 1) {
                return null;
            }
            return (0, token_service_1.createTokenPair)(tx, storedToken.user);
        });
        if (!tokens) {
            return res.status(401).json({ message: "Invalid refresh token" });
        }
        return res.status(200).json(tokens);
    }
    catch (error) {
        next(error);
    }
};
exports.default = refreshToken;
//# sourceMappingURL=refreshToken.js.map