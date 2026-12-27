import type { NextFunction, Request, Response } from "express";
import { prisma } from "@/lib/prisma";
import { dispatchEmailEvent } from "@/modules/email/email.service";
import {
  EmailVerificationSchema,
  ResendVerificationSchema,
} from "../auth.schema";
import {
  compareVerificationCode,
  generateVerificationCode,
  hashVerificationCode,
} from "../auth.service";

export const verifyEmail = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsedBody = EmailVerificationSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsedBody.data.email },
    });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    if (user.status === "SUSPENDED" || user.status === "INACTIVE") {
      return res.status(403).json({ error: "Account is not available" });
    }
    if (user.verified && user.status === "ACTIVE") {
      return res.status(200).json({ message: "Email already verified" });
    }

    const verificationCodes = await prisma.verificationCode.findMany({
      where: {
        userId: user.id,
        status: "PENDING",
        type: "ACCOUNT_VERIFICATION",
      },
      orderBy: { issuedAt: "desc" },
      take: 5,
    });

    const verificationCode = (
      await Promise.all(
        verificationCodes.map(async (candidate) => {
          const matches = await compareVerificationCode(
            parsedBody.data.code,
            candidate.code,
          );
          return matches ? candidate : null;
        }),
      )
    ).find(Boolean);

    if (!verificationCode) {
      return res.status(400).json({ error: "Invalid verification code" });
    }

    if (verificationCode.expiresAt.getTime() < Date.now()) {
      await prisma.verificationCode.update({
        where: { id: verificationCode.id },
        data: { status: "EXPIRED" },
      });
      return res.status(400).json({ error: "Verification code expired" });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { verified: true, status: "ACTIVE" },
      }),
      prisma.verificationCode.update({
        where: { id: verificationCode.id },
        data: { status: "USED", verifiedAt: new Date() },
      }),
      prisma.verificationCode.updateMany({
        where: {
          userId: user.id,
          id: { not: verificationCode.id },
          status: "PENDING",
          type: "ACCOUNT_VERIFICATION",
        },
        data: { status: "EXPIRED" },
      }),
    ]);

    dispatchEmailEvent({
      eventId: `${user.id}:verification-success:${verificationCode.id}`,
      recipient: user.email,
      subject: "Email Verified Successfully",
      body: `Hello ${user.name},\n\nYour email has been successfully verified. You can now log in to your account.\n\nBest regards,\nThe Team`,
      source: "verify-email",
    });

    return res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    next(error);
  }
};

export const resendVerification = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsedBody = ResendVerificationSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsedBody.data.email },
      select: { id: true, email: true, name: true, verified: true, status: true },
    });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    if (user.status === "SUSPENDED" || user.status === "INACTIVE") {
      return res.status(403).json({ error: "Account is not available" });
    }
    if (user.verified && user.status === "ACTIVE") {
      return res.status(200).json({ message: "Email already verified" });
    }

    const code = generateVerificationCode();
    const hashedCode = await hashVerificationCode(code);

    const verificationCode = await prisma.$transaction(async (tx) => {
      await tx.verificationCode.updateMany({
        where: {
          userId: user.id,
          status: "PENDING",
          type: "ACCOUNT_VERIFICATION",
        },
        data: { status: "EXPIRED" },
      });

      return tx.verificationCode.create({
        data: {
          userId: user.id,
          code: hashedCode,
          expiresAt: new Date(Date.now() + 1000 * 60 * 15),
        },
        select: { id: true },
      });
    });

    dispatchEmailEvent({
      eventId: `${user.id}:verification-email:${verificationCode.id}`,
      recipient: user.email,
      subject: "Verify your email",
      body: `Your verification code is ${code}`,
      source: "resend_verification",
    });

    return res.status(200).json({ message: "Verification email sent" });
  } catch (error) {
    next(error);
  }
};
