"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../lib/prisma");
const auth_schema_1 = require("../schemas/auth.schema");
const verification_service_1 = require("../services/verification.service");
const bcrypt_1 = __importDefault(require("bcrypt"));
const resetPassword = async (req, res, next) => {
    try {
        const parsedBody = auth_schema_1.ResetPasswordSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        const user = await prisma_1.prisma.user.findUnique({
            where: { email: parsedBody.data.email },
            select: { id: true, verified: true, status: true },
        });
        if (!user || !user.verified || user.status !== "ACTIVE") {
            return res.status(400).json({ error: "Invalid reset code" });
        }
        const candidates = await prisma_1.prisma.verificationCode.findMany({
            where: {
                userId: user.id,
                status: "PENDING",
                type: "PASSWORD_RESET",
            },
            orderBy: { issuedAt: "desc" },
            take: 5,
        });
        const matchedCode = (await Promise.all(candidates.map(async (candidate) => {
            const matches = await (0, verification_service_1.compareVerificationCode)(parsedBody.data.code, candidate.code);
            return matches ? candidate : null;
        }))).find(Boolean);
        if (!matchedCode) {
            return res.status(400).json({ error: "Invalid reset code" });
        }
        if (matchedCode.expiresAt.getTime() < Date.now()) {
            await prisma_1.prisma.verificationCode.update({
                where: { id: matchedCode.id },
                data: { status: "EXPIRED" },
            });
            return res.status(400).json({ error: "Reset code expired" });
        }
        const salt = await bcrypt_1.default.genSalt(10);
        const hashedPassword = await bcrypt_1.default.hash(parsedBody.data.newPassword, salt);
        const now = new Date();
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.user.update({
                where: { id: user.id },
                data: { password: hashedPassword },
            }),
            prisma_1.prisma.verificationCode.update({
                where: { id: matchedCode.id },
                data: { status: "USED", verifiedAt: now },
            }),
            prisma_1.prisma.verificationCode.updateMany({
                where: {
                    userId: user.id,
                    id: { not: matchedCode.id },
                    status: "PENDING",
                    type: "PASSWORD_RESET",
                },
                data: { status: "EXPIRED" },
            }),
            prisma_1.prisma.refreshToken.updateMany({
                where: { userId: user.id, revokedAt: null },
                data: { revokedAt: now },
            }),
        ]);
        return res.status(200).json({ message: "Password reset successfully" });
    }
    catch (error) {
        next(error);
    }
};
exports.default = resetPassword;
//# sourceMappingURL=resetPassword.js.map