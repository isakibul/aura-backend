"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInventoryWithHistory = exports.getInventoryQuantity = exports.updateInventoryQuantity = exports.createInventoryRecord = void 0;
const prisma_1 = require("../lib/prisma");
const createInventoryRecord = async (input) => {
    const existingInventory = await prisma_1.prisma.inventory.findFirst({
        where: {
            OR: [{ productId: input.productId }, { sku: input.sku }],
        },
        select: {
            id: true,
            productId: true,
            sku: true,
            quantity: true,
        },
    });
    if (existingInventory) {
        if (existingInventory.productId !== input.productId ||
            existingInventory.sku !== input.sku) {
            return {
                status: "conflict",
                message: "Inventory already exists for this product or SKU",
            };
        }
        return {
            status: "exists",
            inventory: {
                id: existingInventory.id,
                quantity: existingInventory.quantity,
            },
        };
    }
    try {
        const inventory = await prisma_1.prisma.inventory.create({
            data: {
                ...input,
                histories: {
                    create: {
                        actionType: "In",
                        quantityChanged: input.quantity,
                        lastQuantity: 0,
                        newQuantity: input.quantity,
                    },
                },
            },
            select: {
                id: true,
                quantity: true,
            },
        });
        return {
            status: "created",
            inventory,
        };
    }
    catch (error) {
        if (typeof error === "object" && error && "code" in error) {
            const code = error.code;
            if (code === "P2002") {
                return {
                    status: "conflict",
                    message: "Inventory already exists for this product or SKU",
                };
            }
        }
        throw error;
    }
};
exports.createInventoryRecord = createInventoryRecord;
const updateInventoryQuantity = async (id, { actionType, quantity }) => {
    const updatedInventory = await prisma_1.prisma.$transaction(async (tx) => {
        const inventory = await tx.inventory.findUnique({
            where: { id },
            select: {
                id: true,
                quantity: true,
            },
        });
        if (!inventory) {
            return null;
        }
        const updated = actionType === "In"
            ? await tx.inventory.update({
                where: { id },
                data: {
                    quantity: {
                        increment: quantity,
                    },
                },
                select: {
                    id: true,
                    quantity: true,
                },
            })
            : await tx.inventory
                .update({
                where: {
                    id,
                    quantity: {
                        gte: quantity,
                    },
                },
                data: {
                    quantity: {
                        decrement: quantity,
                    },
                },
                select: {
                    id: true,
                    quantity: true,
                },
            })
                .catch(() => null);
        if (!updated) {
            return "INSUFFICIENT";
        }
        await tx.history.create({
            data: {
                inventoryId: id,
                actionType,
                quantityChanged: quantity,
                lastQuantity: actionType === "In"
                    ? updated.quantity - quantity
                    : updated.quantity + quantity,
                newQuantity: updated.quantity,
            },
        });
        return updated;
    });
    if (!updatedInventory) {
        return { status: "not_found" };
    }
    if (updatedInventory === "INSUFFICIENT") {
        return { status: "insufficient" };
    }
    return {
        status: "updated",
        inventory: updatedInventory,
    };
};
exports.updateInventoryQuantity = updateInventoryQuantity;
const getInventoryQuantity = async (id) => {
    return prisma_1.prisma.inventory.findUnique({
        where: { id },
        select: {
            quantity: true,
        },
    });
};
exports.getInventoryQuantity = getInventoryQuantity;
const getInventoryWithHistory = async (id, historyLimit) => {
    return prisma_1.prisma.inventory.findUnique({
        where: { id },
        include: {
            histories: {
                orderBy: {
                    createdAt: "desc",
                },
                take: historyLimit,
            },
        },
    });
};
exports.getInventoryWithHistory = getInventoryWithHistory;
//# sourceMappingURL=inventory.service.js.map