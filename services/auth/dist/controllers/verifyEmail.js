"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../lib/prisma");
const queue_1 = __importStar(require("../lib/queue"));
const auth_schema_1 = require("../schemas/auth.schema");
const verification_service_1 = require("../services/verification.service");
const verifyEmail = async (req, res, next) => {
    try {
        /**
         * Validate the request body
         */
        const parsedBody = auth_schema_1.EmailVerificationSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        /**
         * Check if the user with exmail exists
         */
        const user = await prisma_1.prisma.user.findUnique({
            where: {
                email: parsedBody.data.email,
            },
        });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        if (user.verified && user.status === "ACTIVE") {
            return res.status(200).json({ message: "Email already verified" });
        }
        /**
         * Find the verification code for the user
         */
        const verificationCodes = await prisma_1.prisma.verificationCode.findMany({
            where: {
                userId: user.id,
                status: "PENDING",
                type: "ACCOUNT_VERIFICATION",
            },
            orderBy: {
                issuedAt: "desc",
            },
            take: 5,
        });
        const verificationCode = (await Promise.all(verificationCodes.map(async (candidate) => {
            const matches = await (0, verification_service_1.compareVerificationCode)(parsedBody.data.code, candidate.code);
            return matches ? candidate : null;
        }))).find(Boolean);
        if (!verificationCode) {
            return res.status(400).json({ error: "Invalid verification code" });
        }
        /**
         * Check if the verification code is expired
         */
        if (verificationCode.expiresAt.getTime() < Date.now()) {
            await prisma_1.prisma.verificationCode.update({
                where: { id: verificationCode.id },
                data: { status: "EXPIRED" },
            });
            return res.status(400).json({ error: "Verification code expired" });
        }
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.user.update({
                where: { id: user.id },
                data: { verified: true, status: "ACTIVE" },
            }),
            prisma_1.prisma.verificationCode.update({
                where: { id: verificationCode.id },
                data: { status: "USED", verifiedAt: new Date() },
            }),
            prisma_1.prisma.verificationCode.updateMany({
                where: {
                    userId: user.id,
                    id: {
                        not: verificationCode.id,
                    },
                    status: "PENDING",
                    type: "ACCOUNT_VERIFICATION",
                },
                data: {
                    status: "EXPIRED",
                },
            }),
        ]);
        await (0, queue_1.default)(queue_1.EMAIL_ROUTING_KEYS.VERIFICATION_SUCCESS_REQUESTED, {
            eventId: `${user.id}:verification-success:${verificationCode.id}`,
            userId: user.id,
            recipient: user.email,
            subject: "Email Verified Successfully",
            body: `Hello ${user.name},\n\nYour email has been successfully verified. You can now log in to your account.\n\nBest regards,\nThe Team`,
            source: "verify-email",
        });
        return res.status(200).json({ message: "Email verified successfully" });
    }
    catch (error) {
        next(error);
    }
};
exports.default = verifyEmail;
//# sourceMappingURL=verifyEmail.js.map