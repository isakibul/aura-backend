"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartItemUpdateSchema = exports.CartItemSchema = void 0;
const zod_1 = require("zod");
exports.CartItemSchema = zod_1.z.object({
    productId: zod_1.z.string().min(1),
    inventoryId: zod_1.z.string().min(1),
    quantity: zod_1.z.number().int().nonnegative(),
});
exports.CartItemUpdateSchema = zod_1.z.object({
    quantity: zod_1.z.number().int().nonnegative(),
});
//# sourceMappingURL=cart.schema.js.map