import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  product: {
    findUnique: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import deleteProduct from "@/controllers/deleteProduct";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

const headersFor = (role: string) => ({
  "x-user-id": "user-1",
  "x-user-email": "ada@example.com",
  "x-user-name": "Ada",
  "x-user-role": role,
});

describe("deleteProduct controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    const res = createResponse();
    await deleteProduct(
      { headers: {}, params: { id: "prod-1" } } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns 403 for non-admin users", async () => {
    const res = createResponse();
    await deleteProduct(
      { headers: headersFor("USER"), params: { id: "prod-1" } } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("returns 404 when product does not exist", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);
    const res = createResponse();
    await deleteProduct(
      { headers: headersFor("ADMIN"), params: { id: "prod-1" } } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("deletes product for ADMIN and returns 200", async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: "prod-1" });
    prismaMock.product.delete.mockResolvedValue({ id: "prod-1" });
    const res = createResponse();
    await deleteProduct(
      { headers: headersFor("ADMIN"), params: { id: "prod-1" } } as any,
      res as any,
      vi.fn(),
    );
    expect(prismaMock.product.delete).toHaveBeenCalledWith({
      where: { id: "prod-1" },
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: "Product deleted" });
  });
});
