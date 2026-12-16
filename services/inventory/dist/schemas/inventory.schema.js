"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryDetailsQuerySchema = exports.InventoryUpdateDTOSchema = exports.InventoryCreateDTOSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
exports.InventoryCreateDTOSchema = zod_1.z.object({
    productId: zod_1.z.string().min(1),
    sku: zod_1.z.string().trim().min(3).max(10).toUpperCase(),
    quantity: zod_1.z.number().int().nonnegative().optional().default(0),
});
exports.InventoryUpdateDTOSchema = zod_1.z.object({
    quantity: zod_1.z.number().int().positive(),
    actionType: zod_1.z.nativeEnum(client_1.ActionType),
});
exports.InventoryDetailsQuerySchema = zod_1.z.object({
    historyLimit: zod_1.z.coerce.number().int().min(1).max(200).optional().default(50),
});
//# sourceMappingURL=inventory.schema.js.map