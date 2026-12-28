import bcrypt from "bcrypt";
import type { NextFunction, Request, Response } from "express";
import { recordAuditLog } from "@/lib/audit";
import { getAuthenticatedUser, isAdmin, isAdminViewer, isSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import {
  AdminUserCreateSchema,
  AdminUserQuerySchema,
  AdminUserUpdateSchema,
} from "../auth.schema";

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  verified: true,
  createdAt: true,
  updatedAt: true,
} as const;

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
    if (!isAdminViewer(authUser)) {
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
        select: USER_SELECT,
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

export const createAuthUser = async (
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

    const parsedBody = AdminUserCreateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const { name, email, password, role, status, verified } = parsedBody.data;
    if (role !== "USER" && !isSuperAdmin(authUser)) {
      return res.status(403).json({
        message: "Only a Superadmin can create Admin or Superadmin accounts",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
      const created = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name,
            email,
            password: hashedPassword,
            role,
            status,
            verified,
          },
          select: USER_SELECT,
        });

        await tx.userProfile.create({
          data: {
            authUserId: user.id,
            name: user.name,
            email: user.email,
          },
        });

        return user;
      });

      recordAuditLog({
        actor: authUser,
        action: "CREATE_USER",
        entity: "User",
        entityId: created.id,
        metadata: { email: created.email, role: created.role },
      });

      return res.status(201).json(created);
    } catch (error) {
      if (
        typeof error === "object" &&
        error &&
        "code" in error &&
        (error as { code?: string }).code === "P2002"
      ) {
        return res
          .status(409)
          .json({ message: "An account with this email already exists" });
      }
      throw error;
    }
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
    const { name, email, password, role, status, verified } = parsedBody.data;

    if (
      targetId === authUser.id &&
      ((role && role !== authUser.role) ||
        (status && status !== "ACTIVE") ||
        verified === false)
    ) {
      return res
        .status(400)
        .json({ message: "You cannot demote, unverify, or deactivate your own account" });
    }

    const existing = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, role: true, status: true },
    });
    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }

    const superAdmin = isSuperAdmin(authUser);

    if (targetId !== authUser.id && existing.role !== "USER" && !superAdmin) {
      return res.status(403).json({
        message: "Only a Superadmin can modify Admin or Superadmin accounts",
      });
    }

    if (role !== undefined && role !== existing.role && !superAdmin) {
      return res.status(403).json({
        message: "Only a Superadmin can change account roles",
      });
    }

    if (
      existing.role === "SUPERADMIN" &&
      ((role && role !== "SUPERADMIN") ||
        (status && status !== "ACTIVE") ||
        verified === false)
    ) {
      const activeSuperAdmins = await prisma.user.count({
        where: { role: "SUPERADMIN", status: "ACTIVE", verified: true },
      });
      if (activeSuperAdmins <= 1) {
        return res.status(400).json({
          message: "Cannot demote, unverify, or deactivate the last active Superadmin",
        });
      }
    }

    const hashedPassword = password ? await bcrypt.hash(password, 10) : undefined;
    const shouldRevoke =
      status === "SUSPENDED" ||
      status === "INACTIVE" ||
      verified === false ||
      Boolean(hashedPassword);

    try {
      const updated = await prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id: targetId },
          data: {
            ...(name !== undefined ? { name } : {}),
            ...(email !== undefined ? { email } : {}),
            ...(hashedPassword !== undefined ? { password: hashedPassword } : {}),
            ...(role !== undefined ? { role } : {}),
            ...(status !== undefined ? { status } : {}),
            ...(verified !== undefined ? { verified } : {}),
          },
          select: USER_SELECT,
        });

        if (name !== undefined || email !== undefined) {
          await tx.userProfile.updateMany({
            where: { authUserId: targetId },
            data: {
              ...(name !== undefined ? { name } : {}),
              ...(email !== undefined ? { email } : {}),
            },
          });
        }

        if (shouldRevoke) {
          await tx.refreshToken.updateMany({
            where: { userId: targetId, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }

        return user;
      });

      if (shouldRevoke) {
        await redis
          .setex(`auth:revoked-before:${targetId}`, 60, String(Date.now()))
          .catch(() => {});
      }

      recordAuditLog({
        actor: authUser,
        action: "UPDATE_USER",
        entity: "User",
        entityId: updated.id,
        metadata: {
          email: updated.email,
          role: updated.role,
          status: updated.status,
          ...(hashedPassword ? { passwordReset: true } : {}),
        },
      });

      return res.status(200).json(updated);
    } catch (error) {
      if (
        typeof error === "object" &&
        error &&
        "code" in error &&
        (error as { code?: string }).code === "P2002"
      ) {
        return res
          .status(409)
          .json({ message: "An account with this email already exists" });
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

export const deleteAuthUser = async (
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

    const targetId = String(req.params.id);
    if (targetId === authUser.id) {
      return res
        .status(400)
        .json({ message: "You cannot delete your own account" });
    }

    const existing = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, email: true, role: true },
    });
    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }

    if (existing.role !== "USER" && !isSuperAdmin(authUser)) {
      return res.status(403).json({
        message: "Only a Superadmin can delete Admin or Superadmin accounts",
      });
    }

    if (existing.role === "SUPERADMIN") {
      const superAdminCount = await prisma.user.count({
        where: { role: "SUPERADMIN", status: "ACTIVE", verified: true },
      });
      if (superAdminCount <= 1) {
        return res.status(400).json({
          message: "Cannot delete the last active Superadmin account",
        });
      }
    }

    await prisma.user.delete({ where: { id: targetId } });
    await redis
      .setex(`auth:revoked-before:${targetId}`, 60, String(Date.now()))
      .catch(() => {});

    recordAuditLog({
      actor: authUser,
      action: "DELETE_USER",
      entity: "User",
      entityId: targetId,
      metadata: { email: existing.email, role: existing.role },
    });

    return res.status(200).json({ message: "User deleted" });
  } catch (error) {
    next(error);
  }
};
