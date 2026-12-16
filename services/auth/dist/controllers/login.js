"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../lib/prisma");
const auth_schema_1 = require("../schemas/auth.schema");
const token_service_1 = require("../services/token.service");
const bcrypt_1 = __importDefault(require("bcrypt"));
const createLoginHistory = async (info) => {
    await prisma_1.prisma.loginHistory.create({
        data: {
            userId: info.userId,
            userAgent: info.userAgent,
            ipAddress: info.ipAddress,
            attempt: info.attempt,
        },
    });
};
const login = async (req, res, next) => {
    try {
        const ipAddress = req.headers["x-forwarded-for"] || req.ip || "";
        const userAgent = req.headers["user-agent"] || "";
        /**
         * Validate the request body
         */
        const pareseBody = auth_schema_1.UserLoginSchema.safeParse(req.body);
        if (!pareseBody.success) {
            return res.status(400).json({
                error: pareseBody.error.message,
            });
        }
        const { email, password } = pareseBody.data;
        /**
         * Check if the user exists
         */
        const user = await prisma_1.prisma.user.findUnique({
            where: {
                email: pareseBody.data.email,
            },
        });
        if (!user) {
            return res.status(401).json({
                message: "Invalid credentials",
            });
        }
        /**
         * Compare password
         */
        const isMatch = await bcrypt_1.default.compare(password, user.password);
        if (!isMatch) {
            await createLoginHistory({
                userId: user.id,
                userAgent,
                ipAddress,
                attempt: "FAILED",
            });
            return res.status(401).json({
                message: "Invalid credentials",
            });
        }
        /**
         * Check if the user is verified
         */
        if (!user.verified) {
            await createLoginHistory({
                userId: user.id,
                userAgent,
                ipAddress,
                attempt: "FAILED",
            });
            return res.status(403).json({
                message: "Account is not available",
            });
        }
        /**
         * Check if the account is active
         */
        if (user.status !== "ACTIVE") {
            await createLoginHistory({
                userId: user.id,
                userAgent,
                ipAddress,
                attempt: "FAILED",
            });
            return res.status(403).json({
                message: "Account is not available",
            });
        }
        const tokens = await (0, token_service_1.createTokenPair)(prisma_1.prisma, user);
        await createLoginHistory({
            userId: user.id,
            userAgent,
            ipAddress,
            attempt: "SUCCESS",
        });
        return res.status(200).json({
            ...tokens,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.default = login;
//# sourceMappingURL=login.js.map