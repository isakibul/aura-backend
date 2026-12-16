import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMock = vi.hoisted(() => ({
  put: vi.fn(),
  isAxiosError: vi.fn(),
}));

vi.mock("axios", () => ({
  default: axiosMock,
}));

import { INTERNAL_GATEWAY_SECRET, INVENTORY_SERVICE_URL } from "@/config";
import { updateInventory } from "@/clients/inventory.client";

describe("cart inventory client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends PUT request with internal gateway headers", async () => {
    axiosMock.put.mockResolvedValue({ status: 200 });

    await updateInventory("inv-1", 3, "Out");

    expect(axiosMock.put).toHaveBeenCalledWith(
      `${INVENTORY_SERVICE_URL}/inventories/inv-1`,
      { quantity: 3, actionType: "Out" },
      {
        timeout: 5000,
        headers: {
          "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET,
          "x-internal-service": "cart",
        },
      },
    );
  });

  it("propagates errors when inventory update fails", async () => {
    axiosMock.put.mockRejectedValue(new Error("Insufficient stock"));

    await expect(updateInventory("inv-1", 10, "Out")).rejects.toThrow(
      "Insufficient stock",
    );
  });
});
