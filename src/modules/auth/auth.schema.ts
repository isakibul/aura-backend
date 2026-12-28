import { z } from "zod";

const normalizedEmail = z.string().trim().email().toLowerCase();

export const UserCreateSchema = z.object({
  email: normalizedEmail,
  password: z.string().min(8).max(128),
  name: z.string().trim().min(2).max(50),
});

export const UserLoginSchema = z.object({
  email: normalizedEmail,
  password: z.string().min(1),
});

export const AccessTokenSchema = z.object({
  accessToken: z.string(),
});

export const EmailVerificationSchema = z.object({
  email: normalizedEmail,
  code: z.string().length(6),
});

export const ResendVerificationSchema = z.object({
  email: normalizedEmail,
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(64),
});

export const ForgotPasswordSchema = z.object({
  email: normalizedEmail,
});

export const ResetPasswordSchema = z.object({
  email: normalizedEmail,
  code: z.string().length(6),
  newPassword: z.string().min(8).max(128),
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const AdminUserQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  search: z.string().trim().optional(),
  role: z.enum(["USER", "DEMO_ADMIN", "ADMIN", "SUPERADMIN"]).optional(),
  status: z.enum(["PENDING", "ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
});

export const AdminUserCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(50),
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(8).max(128),
    role: z.enum(["USER", "DEMO_ADMIN", "ADMIN", "SUPERADMIN"]).optional().default("USER"),
    status: z
      .enum(["PENDING", "ACTIVE", "INACTIVE", "SUSPENDED"])
      .optional()
      .default("ACTIVE"),
    verified: z.boolean().optional().default(true),
  })
  .strict();

export const AdminUserUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(50).optional(),
    email: z.string().trim().email().toLowerCase().optional(),
    password: z.string().min(8).max(128).optional(),
    role: z.enum(["USER", "DEMO_ADMIN", "ADMIN", "SUPERADMIN"]).optional(),
    status: z.enum(["PENDING", "ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
    verified: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.email !== undefined ||
      data.password !== undefined ||
      data.role !== undefined ||
      data.status !== undefined ||
      data.verified !== undefined,
    { message: "At least one field must be provided" },
  );
