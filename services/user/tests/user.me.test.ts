import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import getMyUser from "@/controllers/getMyUser";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

describe("getMyUser controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    const res = createResponse();
    await getMyUser({ headers: {} } as any, res as any, vi.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns 404 when user profile does not exist", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const res = createResponse();
    await getMyUser(
      {
        headers: {
          "x-user-id": "auth-1",
          "x-user-email": "ada@example.com",
          "x-user-name": "Ada",
        },
      } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("returns 200 with authenticated user profile", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "profile-1",
      authUserId: "auth-1",
      email: "ada@example.com",
      name: "Ada",
    });
    const res = createResponse();
    await getMyUser(
      {
        headers: {
          "x-user-id": "auth-1",
          "x-user-email": "ada@example.com",
          "x-user-name": "Ada",
        },
      } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ id: "profile-1", authUserId: "auth-1" }),
    );
  });
});
