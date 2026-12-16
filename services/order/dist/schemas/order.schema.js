"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductDetailsSchema = exports.CartItemSchema = exports.OrderStatusUpdateSchema = exports.OrderQuerySchema = exports.OrderSchema = void 0;
const zod_1 = require("zod");
exports.OrderSchema = zod_1.z.object({
    cartSessionId: zod_1.z.string().min(1),
    shippingName: zod_1.z.string().trim().min(1).max(120).optional(),
    shippingPhone: zod_1.z.string().trim().min(1).max(40).optional(),
    shippingAddress: zod_1.z.string().trim().min(1).max(500).optional(),
    paymentMethod: zod_1.z.enum(["COD"]).optional().default("COD"),
});
exports.OrderQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().positive().optional().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).optional().default(20),
});
exports.OrderStatusUpdateSchema = zod_1.z.object({
    status: zod_1.z.enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]),
});
exports.CartItemSchema = zod_1.z.object({
    productId: zod_1.z.string(),
    inventoryId: zod_1.z.string(),
    quantity: zod_1.z.number().int().positive(),
});
exports.ProductDetailsSchema = zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    sku: zod_1.z.string(),
    price: zod_1.z.number().nonnegative(),
});
//# sourceMappingURL=order.schema.js.map