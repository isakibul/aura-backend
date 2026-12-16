import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}));

const bcryptMock = vi.hoisted(() => ({
  hash: vi.fn(),
}));

const axiosMock = vi.hoisted(() => ({
  post: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("bcrypt", () => ({ default: bcryptMock }));
vi.mock("axios", () => ({ default: axiosMock }));

import { seedAdminUser } from "@/services/seedAdmin.service";

describe("seedAdminUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("skips seeding when email or password is missing", async () => {
    const result = await seedAdminUser({ email: "", password: "" });
    expect(result).toEqual({ status: "skipped", reason: "missing_env" });
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it("skips seeding when password is shorter than 8 characters", async () => {
    const result = await seedAdminUser({
      email: "admin@nexa.store",
      password: "short",
    });
    expect(result).toEqual({ status: "skipped", reason: "weak_password" });
  });

  it("creates an active verified ADMIN user when not present", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    bcryptMock.hash.mockResolvedValue("hashed-admin-pw");
    prismaMock.user.create.mockResolvedValue({
      id: "admin-1",
      name: "Nexa Admin",
      email: "admin@nexa.store",
    });
    axiosMock.post.mockResolvedValue({ status: 201 });

    const result = await seedAdminUser({
      name: "Nexa Admin",
      email: "admin@nexa.store",
      password: "AdminPassword123!",
    });

    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: {
        name: "Nexa Admin",
        email: "admin@nexa.store",
        password: "hashed-admin-pw",
        role: "ADMIN",
        verified: true,
        status: "ACTIVE",
      },
      select: { id: true, name: true, email: true },
    });
    expect(result).toEqual({ status: "created", userId: "admin-1" });
  });

  it("does nothing when active verified ADMIN already exists", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
      verified: true,
      status: "ACTIVE",
    });

    const result = await seedAdminUser({
      email: "admin@nexa.store",
      password: "AdminPassword123!",
    });

    expect(prismaMock.user.create).not.toHaveBeenCalled();
    expect(prismaMock.user.update).not.toHaveBeenCalled();
    expect(result).toEqual({ status: "exists", userId: "admin-1" });
  });
});
