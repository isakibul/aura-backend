import axios from "axios";
import bcrypt from "bcrypt";
import {
  ADMIN_EMAIL,
  ADMIN_NAME,
  ADMIN_PASSWORD,
  INTERNAL_GATEWAY_SECRET,
  USER_SERVICE,
} from "@/config";
import { prisma } from "@/lib/prisma";
import type { Logger } from "@/lib/logger";

export type SeedAdminOptions = {
  email?: string;
  password?: string;
  name?: string;
  logger?: Logger;
};

export const seedAdminUser = async (options: SeedAdminOptions = {}) => {
  const email = (options.email ?? ADMIN_EMAIL).trim().toLowerCase();
  const password = options.password ?? ADMIN_PASSWORD;
  const name = (options.name ?? ADMIN_NAME).trim() || "Admin";
  const logger = options.logger;

  if (!email || !password) {
    return { status: "skipped" as const, reason: "missing_env" };
  }

  if (password.length < 8) {
    logger?.warn("admin_seed_skipped", {
      reason: "ADMIN_PASSWORD must be at least 8 characters",
    });
    return { status: "skipped" as const, reason: "weak_password" };
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true, verified: true, status: true },
  });

  if (existing) {
    if (
      existing.role !== "ADMIN" ||
      !existing.verified ||
      existing.status !== "ACTIVE"
    ) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: "ADMIN", verified: true, status: "ACTIVE" },
      });
      logger?.info("admin_promoted", { email });
      return { status: "promoted" as const, userId: existing.id };
    }

    return { status: "exists" as const, userId: existing.id };
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const created = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: "ADMIN",
      verified: true,
      status: "ACTIVE",
    },
    select: { id: true, name: true, email: true },
  });

  // Best-effort profile sync to user service
  await axios
    .post(
      `${USER_SERVICE}/users`,
      {
        authUserId: created.id,
        name: created.name,
        email: created.email,
      },
      {
        headers: {
          "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET,
          "x-internal-service": "auth",
        },
        timeout: 3000,
      },
    )
    .catch(() => {});

  logger?.info("admin_seeded", { email: created.email, userId: created.id });
  return { status: "created" as const, userId: created.id };
};
