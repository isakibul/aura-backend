import { prisma } from "@/lib/prisma";
import { AdminUserUpdateSchema } from "@/schemas/auth.schema";
import { NextFunction, Request, Response } from "express";

const getHeader = (req: Request, name: string) => {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
};

const updateAuthUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const requesterId = getHeader(req, "x-user-id");
    const requesterRole = getHeader(req, "x-user-role");

    if (!requesterId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (requesterRole !== "ADMIN") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedBody = AdminUserUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const targetId = String(req.params.id);
    const { role, status, verified } = parsedBody.data;

    if (
      targetId === requesterId &&
      (role === "USER" || (status && status !== "ACTIVE"))
    ) {
      return res
        .status(400)
        .json({ message: "You cannot demote or deactivate your own account" });
    }

    const existing = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true },
    });

    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }

    const shouldRevoke = status === "SUSPENDED" || status === "INACTIVE";

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: targetId },
        data: {
          ...(role !== undefined ? { role } : {}),
          ...(status !== undefined ? { status } : {}),
          ...(verified !== undefined ? { verified } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          verified: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (shouldRevoke) {
        await tx.refreshToken.updateMany({
          where: { userId: targetId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return user;
    });

    return res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
};

export default updateAuthUser;
