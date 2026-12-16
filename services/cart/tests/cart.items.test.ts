import { beforeEach, describe, expect, it, vi } from "vitest";

const redisMock = vi.hoisted(() => ({
  exists: vi.fn(),
  hget: vi.fn(),
  hset: vi.fn(),
  hdel: vi.fn(),
  expire: vi.fn(),
  persist: vi.fn(),
}));

const updateInventoryMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/redis", () => ({ default: redisMock }));
vi.mock("@/clients/inventory.client", () => ({
  updateInventory: updateInventoryMock,
  isInventoryClientError: () => false,
}));

import removeCartItem from "@/controllers/removeCartItem";
import updateCartItem from "@/controllers/updateCartItem";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

describe("cart item update & delete controllers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 when cart session header is missing", async () => {
    const res = createResponse();
    await updateCartItem(
      { headers: {}, params: { productId: "prod-1" }, body: { quantity: 2 } } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("returns 404 when item is not in cart", async () => {
    redisMock.exists.mockResolvedValue(1);
    redisMock.hget.mockResolvedValue(null);
    const res = createResponse();

    await updateCartItem(
      {
        headers: { "x-cart-session-id": "sess-1" },
        params: { productId: "prod-1" },
        body: { quantity: 2 },
      } as any,
      res as any,
      vi.fn(),
    );

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it("updates item quantity and adjusts inventory", async () => {
    redisMock.exists.mockResolvedValue(1);
    redisMock.hget.mockResolvedValue(
      JSON.stringify({ inventoryId: "inv-1", quantity: 1 }),
    );
    updateInventoryMock.mockResolvedValue(undefined);
    const res = createResponse();

    await updateCartItem(
      {
        headers: { "x-cart-session-id": "sess-1" },
        params: { productId: "prod-1" },
        body: { quantity: 4 },
      } as any,
      res as any,
      vi.fn(),
    );

    expect(updateInventoryMock).toHaveBeenCalledWith("inv-1", 3, "Out");
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("removes item from cart and releases inventory", async () => {
    redisMock.exists.mockResolvedValue(1);
    redisMock.hget.mockResolvedValue(
      JSON.stringify({ inventoryId: "inv-1", quantity: 2 }),
    );
    updateInventoryMock.mockResolvedValue(undefined);
    const res = createResponse();

    await removeCartItem(
      {
        headers: { "x-cart-session-id": "sess-1" },
        params: { productId: "prod-1" },
      } as any,
      res as any,
      vi.fn(),
    );

    expect(redisMock.hdel).toHaveBeenCalledWith("cart:sess-1", "prod-1");
    expect(updateInventoryMock).toHaveBeenCalledWith("inv-1", 2, "In");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: "Item removed from cart" });
  });
});
