import bcrypt from "bcrypt";
import crypto, { randomInt } from "crypto";
import type { Prisma } from "@prisma/client";
import { ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD } from "@/config";
import { signAccessToken } from "@/lib/jwt";
import type { Logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { createUserRecord } from "@/modules/user/user.service";

const REFRESH_TOKEN_TTL_DAYS = 30;

type TokenUser = {
  id: string;
  email: string;
  name: string;
  role: string;
};

type DbClient = Prisma.TransactionClient | typeof prisma;

export const hashRefreshToken = (token: string) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const createRefreshToken = async (db: DbClient, userId: string) => {
  const refreshToken = crypto.randomBytes(64).toString("hex");
  const tokenHash = hashRefreshToken(refreshToken);
  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  );

  await db.refreshToken.create({
    data: { userId, tokenHash, expiresAt },
  });

  return refreshToken;
};

export const createTokenPair = async (db: DbClient, user: TokenUser) => {
  const accessToken = signAccessToken(user);
  const refreshToken = await createRefreshToken(db, user.id);

  return { accessToken, refreshToken };
};

export const revokeRefreshToken = async (refreshToken: string) => {
  const tokenHash = hashRefreshToken(refreshToken);

  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
};

export const generateVerificationCode = () => {
  return randomInt(100000, 1000000).toString();
};

export const hashVerificationCode = async (code: string) => {
  return bcrypt.hash(code, 10);
};

export const compareVerificationCode = async (code: string, hash: string) => {
  return bcrypt.compare(code, hash);
};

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
      existing.role !== "SUPERADMIN" ||
      !existing.verified ||
      existing.status !== "ACTIVE"
    ) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: "SUPERADMIN", verified: true, status: "ACTIVE" },
      });
      logger?.info("superadmin_promoted", { email });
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
      role: "SUPERADMIN",
      verified: true,
      status: "ACTIVE",
    },
    select: { id: true, name: true, email: true },
  });

  await createUserRecord({
    authUserId: created.id,
    name: created.name,
    email: created.email,
  }).catch(() => {});

  logger?.info("admin_seeded", { email: created.email, userId: created.id });
  return { status: "created" as const, userId: created.id };
};

export const seedDemoAdminUser = async ({
  logger,
}: {
  logger?: {
    info: (msg: string, meta?: Record<string, unknown>) => void;
    warn: (msg: string, meta?: Record<string, unknown>) => void;
  };
} = {}) => {
  const email = (process.env.DEMO_ADMIN_EMAIL || "demo@nextgear.shop")
    .trim()
    .toLowerCase();
  const password = process.env.DEMO_ADMIN_PASSWORD || "Demo@12345";
  const name = (process.env.DEMO_ADMIN_NAME || "Demo Admin").trim();

  if (!email || !password || password.length < 8) {
    return { status: "skipped" as const, reason: "invalid_env" };
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true, verified: true, status: true },
  });

  if (existing) {
    if (
      existing.role !== "DEMO_ADMIN" ||
      !existing.verified ||
      existing.status !== "ACTIVE"
    ) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: "DEMO_ADMIN", verified: true, status: "ACTIVE" },
      });
      logger?.info("demo_admin_synced", { email });
      return { status: "updated" as const, userId: existing.id };
    }
    return { status: "exists" as const, userId: existing.id };
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const created = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: "DEMO_ADMIN",
      verified: true,
      status: "ACTIVE",
    },
    select: { id: true, name: true, email: true },
  });

  await createUserRecord({
    authUserId: created.id,
    name: created.name,
    email: created.email,
  }).catch(() => {});

  logger?.info("demo_admin_seeded", { email: created.email, userId: created.id });
  return { status: "created" as const, userId: created.id };
};
