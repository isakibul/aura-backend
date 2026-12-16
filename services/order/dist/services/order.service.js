"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateOrderStatusById = exports.cancelOrderById = exports.getAuthorizedOrderById = exports.listOrders = void 0;
const auth_1 = require("../lib/auth");
const prisma_1 = require("../lib/prisma");
const listOrders = async ({ user, page, limit, }) => {
    const where = (0, auth_1.isAdmin)(user) ? {} : { userId: user.id };
    const [orders, total] = await Promise.all([
        prisma_1.prisma.order.findMany({
            where,
            include: {
                orderItems: true,
            },
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma_1.prisma.order.count({ where }),
    ]);
    return {
        orders,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};
exports.listOrders = listOrders;
const getAuthorizedOrderById = async (id, user) => {
    const order = await prisma_1.prisma.order.findUnique({
        where: { id },
        include: {
            orderItems: true,
        },
    });
    if (!order) {
        return { status: "not_found" };
    }
    if (!(0, auth_1.isAdmin)(user) && order.userId !== user.id) {
        return { status: "forbidden" };
    }
    return {
        status: "found",
        order,
    };
};
exports.getAuthorizedOrderById = getAuthorizedOrderById;
const cancelOrderById = async (id, user) => {
    const existing = await (0, exports.getAuthorizedOrderById)(id, user);
    if (existing.status !== "found") {
        return existing;
    }
    if (existing.order.status !== "PENDING" && existing.order.status !== "CONFIRMED") {
        return {
            status: "invalid_state",
            message: `Cannot cancel order in ${existing.order.status} status`,
        };
    }
    const order = await prisma_1.prisma.order.update({
        where: { id },
        data: { status: "CANCELLED" },
        include: { orderItems: true },
    });
    return {
        status: "cancelled",
        order,
    };
};
exports.cancelOrderById = cancelOrderById;
const updateOrderStatusById = async (id, status, user) => {
    if (!(0, auth_1.isAdmin)(user)) {
        return { status: "forbidden" };
    }
    const existing = await prisma_1.prisma.order.findUnique({ where: { id } });
    if (!existing) {
        return { status: "not_found" };
    }
    const order = await prisma_1.prisma.order.update({
        where: { id },
        data: { status },
        include: { orderItems: true },
    });
    return {
        status: "updated",
        order,
    };
};
exports.updateOrderStatusById = updateOrderStatusById;
//# sourceMappingURL=order.service.js.map