"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = require("../lib/prisma");
const auth_schema_1 = require("../schemas/auth.schema");
const getHeader = (req, name) => {
    const value = req.headers[name];
    return Array.isArray(value) ? value[0] : value;
};
const listUsers = async (req, res, next) => {
    try {
        const userId = getHeader(req, "x-user-id");
        const role = getHeader(req, "x-user-role");
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (role !== "ADMIN") {
            return res.status(403).json({ message: "Forbidden" });
        }
        const parsedQuery = auth_schema_1.AdminUserQuerySchema.safeParse(req.query);
        if (!parsedQuery.success) {
            return res.status(400).json({ error: parsedQuery.error.message });
        }
        const { page, limit, search, role: filterRole, status } = parsedQuery.data;
        const where = {
            ...(filterRole ? { role: filterRole } : {}),
            ...(status ? { status } : {}),
            ...(search
                ? {
                    OR: [
                        { name: { contains: search, mode: "insensitive" } },
                        { email: { contains: search, mode: "insensitive" } },
                    ],
                }
                : {}),
        };
        const [users, total] = await Promise.all([
            prisma_1.prisma.user.findMany({
                where,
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
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma_1.prisma.user.count({ where }),
        ]);
        return res.status(200).json({
            data: users,
            meta: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.default = listUsers;
//# sourceMappingURL=listUsers.js.map