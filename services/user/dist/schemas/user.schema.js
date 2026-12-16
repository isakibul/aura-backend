"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserLookupQuerySchema = exports.UserProfileCreateSchema = exports.UserUpdateSchema = exports.UserCreateSchema = void 0;
const zod_1 = require("zod");
exports.UserCreateSchema = zod_1.z.object({
    authUserId: zod_1.z.string().min(1),
    name: zod_1.z.string().trim().min(2).max(50),
    email: zod_1.z.string().email(),
    address: zod_1.z.string().trim().max(255).optional(),
    phone: zod_1.z.string().trim().max(30).optional(),
});
exports.UserUpdateSchema = exports.UserCreateSchema.omit({
    authUserId: true,
}).partial();
exports.UserProfileCreateSchema = zod_1.z
    .object({
    name: zod_1.z.string().trim().min(2).max(50).optional(),
    email: zod_1.z.string().email().optional(),
    address: zod_1.z.string().trim().max(255).optional(),
    phone: zod_1.z.string().trim().max(30).optional(),
})
    .strict();
exports.UserLookupQuerySchema = zod_1.z.object({
    field: zod_1.z.enum(["id", "authUserId"]).optional().default("id"),
    filed: zod_1.z.enum(["id", "authUserId"]).optional(),
});
//# sourceMappingURL=user.schema.js.map