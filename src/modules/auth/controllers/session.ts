import type { LoginAttempt } from "@prisma/client";
import bcrypt from "bcrypt";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "@/lib/prisma";
import { RefreshTokenSchema, UserLoginSchema } from "../auth.schema";
import {
  createTokenPair,
  hashRefreshToken,
  revokeRefreshToken,
} from "../auth.service";

const createLoginHistory = async (info: {
  userId: string;
  userAgent: string | undefined;
  ipAddress: string | null | undefined;
  attempt: LoginAttempt;
}) => {
  await prisma.loginHistory.create({ data: info });
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const ipAddress =
      (req.headers["x-forwarded-for"] as string) || req.ip || "";
    const userAgent = req.headers["user-agent"] || "";

    const parsedBody = UserLoginSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const { email, password } = parsedBody.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await createLoginHistory({
        userId: user.id,
        userAgent,
        ipAddress,
        attempt: "FAILED",
      });
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.verified || user.status !== "ACTIVE") {
      await createLoginHistory({
        userId: user.id,
        userAgent,
        ipAddress,
        attempt: "FAILED",
      });
      return res.status(403).json({ message: "Account is not available" });
    }

    const tokens = await createTokenPair(prisma, user);
    await createLoginHistory({
      userId: user.id,
      userAgent,
      ipAddress,
      attempt: "SUCCESS",
    });

    return res.status(200).json({ ...tokens });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsedBody = RefreshTokenSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const tokenHash = hashRefreshToken(parsedBody.data.refreshToken);
    const now = new Date();

    const tokens = await prisma.$transaction(async (tx) => {
      const storedToken = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              role: true,
              verified: true,
              status: true,
            },
          },
        },
      });

      if (
        !storedToken ||
        storedToken.revokedAt ||
        storedToken.expiresAt.getTime() < now.getTime() ||
        !storedToken.user.verified ||
        storedToken.user.status !== "ACTIVE"
      ) {
        return null;
      }

      const revoke = await tx.refreshToken.updateMany({
        where: {
          id: storedToken.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { revokedAt: now },
      });

      if (revoke.count !== 1) {
        return null;
      }

      return createTokenPair(tx, storedToken.user);
    });

    if (!tokens) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    return res.status(200).json(tokens);
  } catch (error) {
    next(error);
  }
};

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsedBody = RefreshTokenSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    await revokeRefreshToken(parsedBody.data.refreshToken);
    return res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    next(error);
  }
};
