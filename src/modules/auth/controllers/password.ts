import bcrypt from "bcrypt";
import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { dispatchEmailEvent } from "@/modules/email/email.service";
import {
  ChangePasswordSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from "../auth.schema";
import {
  compareVerificationCode,
  generateVerificationCode,
  hashVerificationCode,
} from "../auth.service";

const GENERIC_FORGOT_RESPONSE = {
  message: "If this email is registered, a password reset code has been sent.",
};

export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsedBody = ForgotPasswordSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsedBody.data.email },
      select: { id: true, email: true, verified: true, status: true },
    });

    if (!user || !user.verified || user.status !== "ACTIVE") {
      return res.status(200).json(GENERIC_FORGOT_RESPONSE);
    }

    const code = generateVerificationCode();
    const hashedCode = await hashVerificationCode(code);

    const verificationCode = await prisma.$transaction(async (tx) => {
      await tx.verificationCode.updateMany({
        where: {
          userId: user.id,
          status: "PENDING",
          type: "PASSWORD_RESET",
        },
        data: { status: "EXPIRED" },
      });

      return tx.verificationCode.create({
        data: {
          userId: user.id,
          code: hashedCode,
          type: "PASSWORD_RESET",
          expiresAt: new Date(Date.now() + 1000 * 60 * 15),
        },
        select: { id: true },
      });
    });

    dispatchEmailEvent({
      eventId: `${user.id}:password-reset:${verificationCode.id}`,
      recipient: user.email,
      subject: "Reset your password",
      body: `Your password reset code is ${code}`,
      source: "forgot_password",
    });

    return res.status(200).json(GENERIC_FORGOT_RESPONSE);
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsedBody = ResetPasswordSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsedBody.data.email },
      select: { id: true, verified: true, status: true },
    });

    if (!user || !user.verified || user.status !== "ACTIVE") {
      return res.status(400).json({ error: "Invalid reset code" });
    }

    const candidates = await prisma.verificationCode.findMany({
      where: {
        userId: user.id,
        status: "PENDING",
        type: "PASSWORD_RESET",
      },
      orderBy: { issuedAt: "desc" },
      take: 5,
    });

    const matchedCode = (
      await Promise.all(
        candidates.map(async (candidate) => {
          const matches = await compareVerificationCode(
            parsedBody.data.code,
            candidate.code,
          );
          return matches ? candidate : null;
        }),
      )
    ).find(Boolean);

    if (!matchedCode) {
      return res.status(400).json({ error: "Invalid reset code" });
    }

    if (matchedCode.expiresAt.getTime() < Date.now()) {
      await prisma.verificationCode.update({
        where: { id: matchedCode.id },
        data: { status: "EXPIRED" },
      });
      return res.status(400).json({ error: "Reset code expired" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(parsedBody.data.newPassword, salt);
    const now = new Date();

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      }),
      prisma.verificationCode.update({
        where: { id: matchedCode.id },
        data: { status: "USED", verifiedAt: now },
      }),
      prisma.verificationCode.updateMany({
        where: {
          userId: user.id,
          id: { not: matchedCode.id },
          status: "PENDING",
          type: "PASSWORD_RESET",
        },
        data: { status: "EXPIRED" },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    await redis
      .setex(`auth:revoked-before:${user.id}`, 60, String(Date.now()))
      .catch(() => {});

    return res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedBody = ChangePasswordSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, password: true, verified: true, status: true },
    });

    if (!user || !user.verified || user.status !== "ACTIVE") {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const matches = await bcrypt.compare(
      parsedBody.data.currentPassword,
      user.password,
    );
    if (!matches) {
      return res.status(401).json({ message: "Invalid current password" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(parsedBody.data.newPassword, salt);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await redis
      .setex(`auth:revoked-before:${user.id}`, 60, String(Date.now()))
      .catch(() => {});

    return res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    next(error);
  }
};
