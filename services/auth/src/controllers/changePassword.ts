import { prisma } from "@/lib/prisma";
import { ChangePasswordSchema } from "@/schemas/auth.schema";
import bcrypt from "bcrypt";
import { NextFunction, Request, Response } from "express";

const changePassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userIdHeader = req.headers["x-user-id"];
    const userId = Array.isArray(userIdHeader)
      ? userIdHeader[0]
      : userIdHeader;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedBody = ChangePasswordSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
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

    return res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    next(error);
  }
};

export default changePassword;
