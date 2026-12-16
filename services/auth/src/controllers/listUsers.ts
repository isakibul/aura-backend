import { prisma } from "@/lib/prisma";
import { AdminUserQuerySchema } from "@/schemas/auth.schema";
import { NextFunction, Request, Response } from "express";

const getHeader = (req: Request, name: string) => {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
};

const listUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getHeader(req, "x-user-id");
    const role = getHeader(req, "x-user-role");

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (role !== "ADMIN") {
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

export default listUsers;
