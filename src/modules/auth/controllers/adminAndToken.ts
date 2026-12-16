import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { getJwtSecret } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";
import {
  AccessTokenSchema,
  AdminUserQuerySchema,
  AdminUserUpdateSchema,
} from "../auth.schema";

const JwtPayloadSchema = z.object({
  userId: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1),
  role: z.string().min(1),
});

export const verifyAccessToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice("Bearer ".length).trim()
        : undefined;

    const parseBody = AccessTokenSchema.safeParse({
      accessToken: bearerToken ?? req.body?.accessToken,
    });

    if (!parseBody.success) {
      return res.status(400).json({ error: parseBody.error.message });
    }

    const decodedUnknown = jwt.verify(
      parseBody.data.accessToken,
      getJwtSecret(),
      { algorithms: ["HS256"] },
    );

    const parsedClaims = JwtPayloadSchema.safeParse(decodedUnknown);
    if (!parsedClaims.success) {
      return res.status(401).json({ message: "Invalid token" });
    }

    const user = await prisma.user.findUnique({
      where: { id: parsedClaims.data.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        verified: true,
      },
    });

    if (!user || !user.verified || user.status !== "ACTIVE") {
      return res.status(401).json({ message: "Unauthorized" });
    }

    return res.status(200).json({
      message: "Authorized",
      user,
    });
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ message: "Token expired" });
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Invalid token" });
    }
    next(error);
  }
};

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
