import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

type TokenPayload = {
  userId?: string;
  email?: string;
  name?: string;
  role?: string;
};

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    }) as TokenPayload;

    if (!decoded || typeof decoded !== "object" || !decoded.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        verified: true,
        status: true,
      },
    });

    if (!user || !user.verified || user.status !== "ACTIVE") {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const authenticatedUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };

    if (
      authenticatedUser.role === "DEMO_ADMIN" &&
      req.method !== "GET" &&
      req.method !== "HEAD" &&
      req.method !== "OPTIONS"
    ) {
      return res.status(403).json({
        message: "Demo Admin accounts are read-only. Changes cannot be saved.",
      });
    }

    req.user = authenticatedUser;
    res.locals.user = authenticatedUser;
    return next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
};

export const requireAdminViewer = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (
    req.user.role !== "DEMO_ADMIN" &&
    req.user.role !== "ADMIN" &&
    req.user.role !== "SUPERADMIN"
  ) {
    return res.status(403).json({ message: "Forbidden" });
  }
  return next();
};

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (req.user.role === "DEMO_ADMIN") {
    return res.status(403).json({
      message: "Demo Admin accounts are read-only. Changes cannot be saved.",
    });
  }
  if (req.user.role !== "ADMIN" && req.user.role !== "SUPERADMIN") {
    return res.status(403).json({ message: "Forbidden" });
  }
  return next();
};

export const requireSuperAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (req.user.role !== "SUPERADMIN") {
    return res.status(403).json({ message: "Superadmin access required" });
  }
  return next();
};

export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    }) as TokenPayload;

    if (!decoded || typeof decoded !== "object" || !decoded.userId) {
      return next();
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        verified: true,
        status: true,
      },
    });

    if (user && user.verified && user.status === "ACTIVE") {
      const authenticatedUser = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };
      req.user = authenticatedUser;
      res.locals.user = authenticatedUser;
    }
  } catch {
    // Ignore invalid/expired token on public endpoints
  }

  return next();
};
