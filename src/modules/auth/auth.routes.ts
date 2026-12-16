import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import { createRateLimiter } from "@/middlewares/rateLimit";
import {
  listUsers,
  updateAuthUser,
  verifyAccessToken,
} from "./controllers/adminAndToken";
import login from "./controllers/login";
import {
  changePassword,
  forgotPassword,
  resetPassword,
} from "./controllers/password";
import register from "./controllers/register";
import { logout, refreshToken } from "./controllers/session";
import { resendVerification, verifyEmail } from "./controllers/verification";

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

export const authRouter = Router();

authRouter.post("/auth/register", register);
authRouter.post("/auth/login", loginLimiter, login);
authRouter.post("/auth/refresh-token", refreshToken);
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
authRouter.post("/auth/change-password", requireAuth, changePassword);
authRouter.get("/auth/users", requireAuth, listUsers);
authRouter.patch("/auth/users/:id", requireAuth, updateAuthUser);
