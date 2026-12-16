import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findMany: vi.fn(),
    count: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  refreshToken: {
    updateMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import listUsers from "@/controllers/listUsers";
import updateAuthUser from "@/controllers/updateAuthUser";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

describe("admin auth user management controllers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects non-admin on GET /auth/users with 403", async () => {
    const res = createResponse();
    await listUsers(
      { headers: { "x-user-id": "u-1", "x-user-role": "USER" }, query: {} } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("lists users with pagination metadata for ADMIN", async () => {
    prismaMock.user.findMany.mockResolvedValue([
      { id: "u-1", name: "Ada", email: "ada@example.com", role: "USER", status: "ACTIVE", verified: true },
    ]);
    prismaMock.user.count.mockResolvedValue(1);
    const res = createResponse();

    await listUsers(
      {
        headers: { "x-user-id": "admin-1", "x-user-role": "ADMIN" },
        query: { page: "1", limit: "20" },
      } as any,
      res as any,
      vi.fn(),
    );

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      data: expect.arrayContaining([expect.objectContaining({ id: "u-1" })]),
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
  });

  it("blocks admin from demoting or suspending themselves", async () => {
    const res = createResponse();
    await updateAuthUser(
      {
        headers: { "x-user-id": "admin-1", "x-user-role": "ADMIN" },
        params: { id: "admin-1" },
        body: { role: "USER" },
      } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("updates user status to SUSPENDED and revokes refresh tokens", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "u-2" });
    const updateManyMock = vi.fn().mockResolvedValue({ count: 1 });
    prismaMock.$transaction.mockImplementation(async (cb: any) =>
      cb({
        user: {
          update: vi.fn().mockResolvedValue({
            id: "u-2",
            name: "Bob",
            email: "bob@example.com",
            role: "USER",
            status: "SUSPENDED",
            verified: true,
          }),
        },
        refreshToken: { updateMany: updateManyMock },
      }),
    );
    const res = createResponse();

    await updateAuthUser(
      {
        headers: { "x-user-id": "admin-1", "x-user-role": "ADMIN" },
        params: { id: "u-2" },
        body: { status: "SUSPENDED" },
      } as any,
      res as any,
      vi.fn(),
    );

    expect(updateManyMock).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ id: "u-2", status: "SUSPENDED" }),
    );
  });
});
