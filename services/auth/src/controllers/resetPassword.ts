import { prisma } from "@/lib/prisma";
import { ResetPasswordSchema } from "@/schemas/auth.schema";
import { compareVerificationCode } from "@/services/verification.service";
import bcrypt from "bcrypt";
import { NextFunction, Request, Response } from "express";

const resetPassword = async (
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

    return res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    next(error);
  }
};

export default resetPassword;
