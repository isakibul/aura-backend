import { prisma } from "@/lib/prisma";
import publishEmailEvent, { EMAIL_ROUTING_KEYS } from "@/lib/queue";
import { ForgotPasswordSchema } from "@/schemas/auth.schema";
import {
  generateVerificationCode,
  hashVerificationCode,
} from "@/services/verification.service";
import { NextFunction, Request, Response } from "express";

const GENERIC_RESPONSE = {
  message: "If this email is registered, a password reset code has been sent.",
};

const forgotPassword = async (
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
      select: {
        id: true,
        email: true,
        verified: true,
        status: true,
      },
    });

    if (!user || !user.verified || user.status !== "ACTIVE") {
      return res.status(200).json(GENERIC_RESPONSE);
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

    await publishEmailEvent(EMAIL_ROUTING_KEYS.VERIFICATION_REQUESTED, {
      eventId: `${user.id}:password-reset:${verificationCode.id}`,
      userId: user.id,
      recipient: user.email,
      subject: "Reset your password",
      body: `Your password reset code is ${code}`,
      source: "forgot_password",
    });

    return res.status(200).json(GENERIC_RESPONSE);
  } catch (error) {
    next(error);
  }
};

export default forgotPassword;
