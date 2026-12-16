"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductDetailsRecord = exports.listProducts = exports.deleteProductRecord = exports.updateProductRecord = exports.createProductRecord = void 0;
const inventory_client_1 = require("../clients/inventory.client");
const auth_1 = require("../lib/auth");
const prisma_1 = require("../lib/prisma");
const createProductRecord = async (input) => {
    let product;
    try {
        product = await prisma_1.prisma.product.create({
            data: input,
        });
    }
    catch (error) {
        if (typeof error === "object" && error && "code" in error) {
            const code = error.code;
            if (code === "P2002") {
                return {
                    status: "conflict",
                    message: "Product with the same SKU already exists",
                };
            }
        }
        throw error;
    }
    try {
        const inventory = await (0, inventory_client_1.createInventoryForProduct)({
            productId: product.id,
            sku: product.sku,
        });
        const updatedProduct = await prisma_1.prisma.product.update({
            where: { id: product.id },
            data: {
                inventoryId: inventory.id,
            },
        });
        return {
            status: "created",
            product: updatedProduct,
        };
    }
    catch (error) {
        await prisma_1.prisma.product.delete({
            where: { id: product.id },
        });
        throw error;
    }
};
exports.createProductRecord = createProductRecord;
const updateProductRecord = async (id, input) => {
    const product = await prisma_1.prisma.product.findUnique({
        where: {
            id,
        },
    });
    if (!product) {
        return {
            status: "not_found",
        };
    }
    const updatedProduct = await prisma_1.prisma.product.update({
        where: {
            id,
        },
        data: input,
    });
    return {
        status: "updated",
        product: updatedProduct,
    };
};
exports.updateProductRecord = updateProductRecord;
const deleteProductRecord = async (id, user) => {
    if (!(0, auth_1.isAdmin)(user)) {
        return { status: "forbidden" };
    }
    const existingProduct = await prisma_1.prisma.product.findUnique({
        where: { id },
    });
    if (!existingProduct) {
        return { status: "not_found" };
    }
    await prisma_1.prisma.product.delete({
        where: { id },
    });
    return { status: "deleted" };
};
exports.deleteProductRecord = deleteProductRecord;
const listProducts = async ({ page, limit, status, search, }) => {
    const where = {
        ...(status ? { status } : {}),
        ...(search
            ? {
                OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { sku: { contains: search, mode: "insensitive" } },
                ],
            }
            : {}),
    };
    const [products, total] = await Promise.all([
        prisma_1.prisma.product.findMany({
            where,
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma_1.prisma.product.count({ where }),
    ]);
    return {
        products,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};
exports.listProducts = listProducts;
const getProductDetailsRecord = async (id) => {
    let product = await prisma_1.prisma.product.findUnique({
        where: { id },
    });
    if (!product) {
        return {
            status: "not_found",
        };
    }
    let inventoryId = product.inventoryId;
    if (inventoryId === null) {
        const inventory = await (0, inventory_client_1.createInventoryForProduct)({
            productId: product.id,
            sku: product.sku,
        });
        product = await prisma_1.prisma.product.update({
            where: { id: product.id },
            data: {
                inventoryId: inventory.id,
            },
        });
        inventoryId = inventory.id;
    }
    const inventory = await (0, inventory_client_1.getInventoryQuantity)(inventoryId);
    return {
        status: "found",
        product,
        stock: inventory.quantity,
        stockStatus: inventory.quantity > 0 ? "In stock" : "Out of stock",
    };
};
exports.getProductDetailsRecord = getProductDetailsRecord;
//# sourceMappingURL=product.service.js.map