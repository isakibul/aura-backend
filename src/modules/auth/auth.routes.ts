import { Router } from "express";
import { requireAdmin, requireAdminViewer, requireAuth } from "@/middlewares/auth";
import { createRateLimiter } from "@/middlewares/rateLimit";
import {
  changePassword,
  createAuthUser,
  deleteAuthUser,
  forgotPassword,
  listUsers,
  login,
  logout,
  refreshToken,
  register,
  resendVerification,
  resetPassword,
  updateAuthUser,
  verifyAccessToken,
  verifyEmail,
} from "./controllers";

const registerLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyPrefix: "register",
});

const refreshLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  keyPrefix: "refresh",
});

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: "login",
});

const verificationLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyPrefix: "verification",
});

const passwordChangeLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: "change-password",
});

export const authRouter = Router();

authRouter.post("/auth/register", registerLimiter, register);
authRouter.post("/auth/login", loginLimiter, login);
authRouter.post("/auth/refresh-token", refreshLimiter, refreshToken);
authRouter.post("/auth/logout", logout);
authRouter.post("/auth/verify-email", verificationLimiter, verifyEmail);
authRouter.post(
  "/auth/resend-verification",
  verificationLimiter,
  resendVerification,
);
authRouter.post("/auth/verify-token", verifyAccessToken);
authRouter.post("/auth/forgot-password", verificationLimiter, forgotPassword);
authRouter.post("/auth/reset-password", verificationLimiter, resetPassword);
authRouter.post(
  "/auth/change-password",
  requireAuth,
  passwordChangeLimiter,
  changePassword,
);
authRouter.get("/auth/users", requireAuth, requireAdminViewer, listUsers);
authRouter.post("/auth/users", requireAuth, requireAdmin, createAuthUser);
authRouter.patch("/auth/users/:id", requireAuth, requireAdmin, updateAuthUser);
authRouter.delete("/auth/users/:id", requireAuth, requireAdmin, deleteAuthUser);
