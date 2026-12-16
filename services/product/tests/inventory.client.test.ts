import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMock = vi.hoisted(() => ({
  post: vi.fn(),
  get: vi.fn(),
}));

vi.mock("axios", () => ({
  default: axiosMock,
}));

import { INTERNAL_GATEWAY_SECRET, INVENTORY_URL } from "@/config";
import {
  createInventoryForProduct,
  getInventoryQuantity,
} from "@/clients/inventory.client";

describe("product inventory client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates inventory for a product with internal headers", async () => {
    axiosMock.post.mockResolvedValue({
      data: { id: "inv-1", quantity: 0 },
    });

    const result = await createInventoryForProduct({
      productId: "prod-1",
      sku: "SKU-1",
    });

    expect(axiosMock.post).toHaveBeenCalledWith(
      `${INVENTORY_URL}/inventories`,
      { productId: "prod-1", sku: "SKU-1" },
      {
        timeout: 5000,
        headers: {
          "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET,
          "x-internal-service": "product",
        },
      },
    );
    expect(result).toEqual({ id: "inv-1", quantity: 0 });
  });

  it("fetches inventory quantity", async () => {
    axiosMock.get.mockResolvedValue({
      data: { quantity: 12 },
    });

    const result = await getInventoryQuantity("inv-1");

    expect(axiosMock.get).toHaveBeenCalledWith(
      `${INVENTORY_URL}/inventories/inv-1`,
      {
        timeout: 5000,
        headers: {
          "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET,
        },
      },
    );
    expect(result).toEqual({ quantity: 12 });
  });
});
