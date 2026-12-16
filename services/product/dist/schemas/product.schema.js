"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryDetailsSchema = exports.InventoryCreateResponseSchema = exports.ProductQuerySchema = exports.ProductUpdateDTOSchema = exports.ProductCreateDTOSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const ProductBaseSchema = zod_1.z.object({
    sku: zod_1.z.string().trim().min(3).max(10).toUpperCase(),
    name: zod_1.z.string().trim().min(3).max(255),
    description: zod_1.z.string().max(1000).optional(),
    imageUrl: zod_1.z.string().trim().max(2000).optional().nullable(),
    price: zod_1.z.number().nonnegative(),
    status: zod_1.z.nativeEnum(client_1.Status),
});
exports.ProductCreateDTOSchema = ProductBaseSchema.extend({
    price: zod_1.z.number().nonnegative().optional().default(0),
    status: zod_1.z.nativeEnum(client_1.Status).optional().default(client_1.Status.DRAFT),
}).strict();
exports.ProductUpdateDTOSchema = ProductBaseSchema.omit({
    sku: true,
})
    .partial()
    .strict();
exports.ProductQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().positive().optional().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).optional().default(20),
    status: zod_1.z.nativeEnum(client_1.Status).optional(),
    search: zod_1.z.string().trim().optional(),
});
exports.InventoryCreateResponseSchema = zod_1.z.object({
    id: zod_1.z.string(),
    quantity: zod_1.z.number().int().nonnegative().optional().default(0),
});
exports.InventoryDetailsSchema = zod_1.z.object({
    quantity: zod_1.z.number().int().nonnegative(),
});
//# sourceMappingURL=product.schema.js.map