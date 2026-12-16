import type { LoginAttempt } from "@prisma/client";
import bcrypt from "bcrypt";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "@/lib/prisma";
import { UserLoginSchema } from "../auth.schema";
import { createTokenPair } from "../services/token.service";

type LoginHistoryInput = {
  userId: string;
  userAgent: string | undefined;
  ipAddress: string | null | undefined;
  attempt: LoginAttempt;
};

const createLoginHistory = async (info: LoginHistoryInput) => {
  await prisma.loginHistory.create({
    data: {
      userId: info.userId,
      userAgent: info.userAgent,
      ipAddress: info.ipAddress,
      attempt: info.attempt,
    },
  });
};

const login = async (req: Request, res: Response, next: NextFunction) => {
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

export default login;
