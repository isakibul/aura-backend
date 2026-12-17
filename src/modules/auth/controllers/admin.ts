import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminUserQuerySchema, AdminUserUpdateSchema } from "../auth.schema";

export const listUsers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdmin(authUser)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedQuery = AdminUserQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(400).json({ error: parsedQuery.error.message });
    }

    const { page, limit, search, role: filterRole, status } = parsedQuery.data;

    const where = {
      ...(filterRole ? { role: filterRole } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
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
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return res.status(200).json({
      data: users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateAuthUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdmin(authUser)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedBody = AdminUserUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const targetId = String(req.params.id);
    const { role, status, verified } = parsedBody.data;

    if (
      targetId === authUser.id &&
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
