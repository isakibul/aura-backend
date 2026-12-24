import type { NextFunction, Request, Response } from "express";
import { prisma } from "@/lib/prisma";

export const getAuditLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const data = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return res.json({ data });
  } catch (err) {
    next(err);
  }
};
