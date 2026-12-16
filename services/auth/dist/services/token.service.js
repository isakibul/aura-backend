"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.revokeRefreshToken = exports.createTokenPair = exports.createRefreshToken = exports.hashRefreshToken = void 0;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../lib/prisma");
const jwt_1 = require("../lib/jwt");
const REFRESH_TOKEN_TTL_DAYS = 30;
const hashRefreshToken = (token) => {
    return crypto_1.default.createHash("sha256").update(token).digest("hex");
};
exports.hashRefreshToken = hashRefreshToken;
const createRefreshToken = async (db, userId) => {
    const refreshToken = crypto_1.default.randomBytes(64).toString("hex");
    const tokenHash = (0, exports.hashRefreshToken)(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
    await db.refreshToken.create({
        data: {
            userId,
            tokenHash,
            expiresAt,
        },
    });
    return refreshToken;
};
exports.createRefreshToken = createRefreshToken;
const createTokenPair = async (db, user) => {
    const accessToken = (0, jwt_1.signAccessToken)(user);
    const refreshToken = await (0, exports.createRefreshToken)(db, user.id);
    return {
        accessToken,
        refreshToken,
    };
};
exports.createTokenPair = createTokenPair;
const revokeRefreshToken = async (refreshToken) => {
    const tokenHash = (0, exports.hashRefreshToken)(refreshToken);
    await prisma_1.prisma.refreshToken.updateMany({
        where: {
            tokenHash,
            revokedAt: null,
        },
        data: {
            revokedAt: new Date(),
        },
    });
};
exports.revokeRefreshToken = revokeRefreshToken;
//# sourceMappingURL=token.service.js.map