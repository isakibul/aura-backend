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
const GENERIC_RESPONSE = {
    message: "If this email is registered, a password reset code has been sent.",
};
const forgotPassword = async (req, res, next) => {
    try {
        const parsedBody = auth_schema_1.ForgotPasswordSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        const user = await prisma_1.prisma.user.findUnique({
            where: { email: parsedBody.data.email },
            select: {
                id: true,
                email: true,
                verified: true,
                status: true,
            },
        });
        if (!user || !user.verified || user.status !== "ACTIVE") {
            return res.status(200).json(GENERIC_RESPONSE);
        }
        const code = (0, verification_service_1.generateVerificationCode)();
        const hashedCode = await (0, verification_service_1.hashVerificationCode)(code);
        const verificationCode = await prisma_1.prisma.$transaction(async (tx) => {
            await tx.verificationCode.updateMany({
                where: {
                    userId: user.id,
                    status: "PENDING",
                    type: "PASSWORD_RESET",
                },
                data: { status: "EXPIRED" },
            });
            return tx.verificationCode.create({
                data: {
                    userId: user.id,
                    code: hashedCode,
                    type: "PASSWORD_RESET",
                    expiresAt: new Date(Date.now() + 1000 * 60 * 15),
                },
                select: { id: true },
            });
        });
        await (0, queue_1.default)(queue_1.EMAIL_ROUTING_KEYS.VERIFICATION_REQUESTED, {
            eventId: `${user.id}:password-reset:${verificationCode.id}`,
            userId: user.id,
            recipient: user.email,
            subject: "Reset your password",
            body: `Your password reset code is ${code}`,
            source: "forgot_password",
        });
        return res.status(200).json(GENERIC_RESPONSE);
    }
    catch (error) {
        next(error);
    }
};
exports.default = forgotPassword;
//# sourceMappingURL=forgotPassword.js.map