"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../lib/prisma");
const auth_schema_1 = require("../schemas/auth.schema");
const bcrypt_1 = __importDefault(require("bcrypt"));
const changePassword = async (req, res, next) => {
    try {
        const userIdHeader = req.headers["x-user-id"];
        const userId = Array.isArray(userIdHeader)
            ? userIdHeader[0]
            : userIdHeader;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const parsedBody = auth_schema_1.ChangePasswordSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, password: true, verified: true, status: true },
        });
        if (!user || !user.verified || user.status !== "ACTIVE") {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const matches = await bcrypt_1.default.compare(parsedBody.data.currentPassword, user.password);
        if (!matches) {
            return res.status(401).json({ message: "Invalid current password" });
        }
        const salt = await bcrypt_1.default.genSalt(10);
        const hashedPassword = await bcrypt_1.default.hash(parsedBody.data.newPassword, salt);
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.user.update({
                where: { id: user.id },
                data: { password: hashedPassword },
            }),
            prisma_1.prisma.refreshToken.updateMany({
                where: { userId: user.id, revokedAt: null },
                data: { revokedAt: new Date() },
            }),
        ]);
        return res.status(200).json({ message: "Password changed successfully" });
    }
    catch (error) {
        next(error);
    }
};
exports.default = changePassword;
//# sourceMappingURL=changePassword.js.map