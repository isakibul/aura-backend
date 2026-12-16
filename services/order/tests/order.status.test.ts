import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  order: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import cancelOrder from "@/controllers/cancelOrder";
import updateOrderStatus from "@/controllers/updateOrderStatus";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

const headersFor = (id: string, role = "USER") => ({
  "x-user-id": id,
  "x-user-email": "ada@example.com",
  "x-user-name": "Ada",
  "x-user-role": role,
});

describe("order cancel & status controllers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("cancels a PENDING order owned by the user", async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      id: "ord-1",
      userId: "user-1",
      status: "PENDING",
      orderItems: [],
    });
    prismaMock.order.update.mockResolvedValue({
      id: "ord-1",
      userId: "user-1",
      status: "CANCELLED",
      orderItems: [],
    });

    const res = createResponse();
    await cancelOrder(
      { headers: headersFor("user-1"), params: { id: "ord-1" } } as any,
      res as any,
      vi.fn(),
    );

    expect(prismaMock.order.update).toHaveBeenCalledWith({
      where: { id: "ord-1" },
      data: { status: "CANCELLED" },
      include: { orderItems: true },
    });
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("rejects cancelling an already SHIPPED order with 400", async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      id: "ord-1",
      userId: "user-1",
      status: "SHIPPED",
      orderItems: [],
    });

    const res = createResponse();
    await cancelOrder(
      { headers: headersFor("user-1"), params: { id: "ord-1" } } as any,
      res as any,
      vi.fn(),
    );

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("forbids non-admin from updating order status", async () => {
    const res = createResponse();
    await updateOrderStatus(
      {
        headers: headersFor("user-1", "USER"),
        params: { id: "ord-1" },
        body: { status: "SHIPPED" },
      } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("allows ADMIN to update order status", async () => {
    prismaMock.order.findUnique.mockResolvedValue({ id: "ord-1" });
    prismaMock.order.update.mockResolvedValue({
      id: "ord-1",
      status: "SHIPPED",
      orderItems: [],
    });

    const res = createResponse();
    await updateOrderStatus(
      {
        headers: headersFor("admin-1", "ADMIN"),
        params: { id: "ord-1" },
        body: { status: "SHIPPED" },
      } as any,
      res as any,
      vi.fn(),
    );

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: "SHIPPED" }),
    );
  });
});
