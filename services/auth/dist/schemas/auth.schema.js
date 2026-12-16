"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminUserUpdateSchema = exports.AdminUserQuerySchema = exports.ChangePasswordSchema = exports.ResetPasswordSchema = exports.ForgotPasswordSchema = exports.RefreshTokenSchema = exports.ResendVerificationSchema = exports.EmailVerificationSchema = exports.AccessTokenSchema = exports.UserLoginSchema = exports.UserCreateSchema = void 0;
const zod_1 = require("zod");
exports.UserCreateSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8).max(128),
    name: zod_1.z.string().trim().min(2).max(50),
});
exports.UserLoginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1),
});
exports.AccessTokenSchema = zod_1.z.object({
    accessToken: zod_1.z.string(),
});
exports.EmailVerificationSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    code: zod_1.z.string().length(6),
});
exports.ResendVerificationSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
});
exports.RefreshTokenSchema = zod_1.z.object({
    refreshToken: zod_1.z.string().min(64),
});
exports.ForgotPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
});
exports.ResetPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    code: zod_1.z.string().length(6),
    newPassword: zod_1.z.string().min(8).max(128),
});
exports.ChangePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1),
    newPassword: zod_1.z.string().min(8).max(128),
});
exports.AdminUserQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().positive().optional().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).optional().default(20),
    search: zod_1.z.string().trim().optional(),
    role: zod_1.z.enum(["USER", "ADMIN"]).optional(),
    status: zod_1.z.enum(["PENDING", "ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
});
exports.AdminUserUpdateSchema = zod_1.z
    .object({
    role: zod_1.z.enum(["USER", "ADMIN"]).optional(),
    status: zod_1.z.enum(["PENDING", "ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
    verified: zod_1.z.boolean().optional(),
})
    .strict()
    .refine((data) => data.role !== undefined ||
    data.status !== undefined ||
    data.verified !== undefined, { message: "At least one field must be provided" });
//# sourceMappingURL=auth.schema.js.map