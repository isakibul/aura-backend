"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../lib/prisma");
const auth_schema_1 = require("../schemas/auth.schema");
const getHeader = (req, name) => {
    const value = req.headers[name];
    return Array.isArray(value) ? value[0] : value;
};
const updateAuthUser = async (req, res, next) => {
    try {
        const requesterId = getHeader(req, "x-user-id");
        const requesterRole = getHeader(req, "x-user-role");
        if (!requesterId) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (requesterRole !== "ADMIN") {
            return res.status(403).json({ message: "Forbidden" });
        }
        const parsedBody = auth_schema_1.AdminUserUpdateSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return res.status(400).json({ error: parsedBody.error.message });
        }
        const targetId = String(req.params.id);
        const { role, status, verified } = parsedBody.data;
        if (targetId === requesterId &&
            (role === "USER" || (status && status !== "ACTIVE"))) {
            return res
                .status(400)
                .json({ message: "You cannot demote or deactivate your own account" });
        }
        const existing = await prisma_1.prisma.user.findUnique({
            where: { id: targetId },
            select: { id: true },
        });
        if (!existing) {
            return res.status(404).json({ message: "User not found" });
        }
        const shouldRevoke = status === "SUSPENDED" || status === "INACTIVE";
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            const user = await tx.user.update({
                where: { id: targetId },
                data: {
                    ...(role !== undefined ? { role } : {}),
                    ...(status !== undefined ? { status } : {}),
                    ...(verified !== undefined ? { verified } : {}),
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    status: true,
                    verified: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            if (shouldRevoke) {
                await tx.refreshToken.updateMany({
                    where: { userId: targetId, revokedAt: null },
                    data: { revokedAt: new Date() },
                });
            }
            return user;
        });
        return res.status(200).json(updated);
    }
    catch (error) {
        next(error);
    }
};
exports.default = updateAuthUser;
//# sourceMappingURL=updateAuthUser.js.map