"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../lib/prisma");
const jwt_1 = require("../lib/jwt");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const auth_schema_1 = require("../schemas/auth.schema");
const zod_1 = require("zod");
const JwtPayloadSchema = zod_1.z.object({
    userId: zod_1.z.string().min(1),
    email: zod_1.z.string().email(),
    name: zod_1.z.string().min(1),
    role: zod_1.z.string().min(1),
});
const verifyAccessToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const bearerToken = typeof authHeader === "string" && authHeader.startsWith("Bearer ")
            ? authHeader.slice("Bearer ".length).trim()
            : undefined;
        const parseBody = auth_schema_1.AccessTokenSchema.safeParse({
            accessToken: bearerToken ?? req.body?.accessToken,
        });
        if (!parseBody.success) {
            return res.status(400).json({
                error: parseBody.error.message,
            });
        }
        const { accessToken } = parseBody.data;
        const decodedUnknown = jsonwebtoken_1.default.verify(accessToken, (0, jwt_1.getJwtSecret)(), {
            algorithms: ["HS256"],
        });
        const parsedClaims = JwtPayloadSchema.safeParse(decodedUnknown);
        if (!parsedClaims.success) {
            return res.status(401).json({ message: "Invalid token" });
        }
        const decoded = parsedClaims.data;
        const user = await prisma_1.prisma.user.findUnique({
            where: {
                id: decoded.userId,
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                status: true,
                verified: true,
            },
        });
        if (!user || !user.verified || user.status !== "ACTIVE") {
            return res.status(401).json({
                message: "Unauthorized",
            });
        }
        return res.status(200).json({
            message: "Authorized",
            user,
        });
    }
    catch (error) {
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            return res.status(401).json({
                message: "Token expired",
            });
        }
        if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
            return res.status(401).json({
                message: "Invalid token",
            });
        }
        next(error);
    }
};
exports.default = verifyAccessToken;
//# sourceMappingURL=verifyAccessToken.js.map