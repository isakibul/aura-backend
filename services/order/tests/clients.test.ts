import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMock = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("axios", () => ({
  default: axiosMock,
}));

import { CART_SERVICE, INTERNAL_GATEWAY_SECRET, PRODUCT_SERVICE } from "@/config";
import { getCartItems } from "@/clients/cart.client";
import { getProductDetails } from "@/clients/product.client";

describe("order HTTP clients", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches and validates cart items", async () => {
    axiosMock.get.mockResolvedValue({
      data: {
        data: [{ productId: "prod-1", inventoryId: "inv-1", quantity: 2 }],
      },
    });

    const items = await getCartItems("sess-1");

    expect(axiosMock.get).toHaveBeenCalledWith(`${CART_SERVICE}/cart/me`, {
      timeout: 5000,
      headers: {
        "x-cart-session-id": "sess-1",
        "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET,
      },
    });
    expect(items).toEqual([
      { productId: "prod-1", inventoryId: "inv-1", quantity: 2 },
    ]);
  });

  it("rejects invalid cart payload", async () => {
    axiosMock.get.mockResolvedValue({
      data: { data: [{ productId: "prod-1", quantity: "bad" }] },
    });

    await expect(getCartItems("sess-1")).rejects.toThrow();
  });

  it("fetches and validates product details", async () => {
    axiosMock.get.mockResolvedValue({
      data: {
        id: "prod-1",
        name: "Phone",
        sku: "SKU-1",
        price: 499,
      },
    });

    const product = await getProductDetails("prod-1");

    expect(axiosMock.get).toHaveBeenCalledWith(
      `${PRODUCT_SERVICE}/products/prod-1`,
      {
        timeout: 5000,
        headers: {
          "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET,
        },
      },
    );
    expect(product).toEqual({
      id: "prod-1",
      name: "Phone",
      sku: "SKU-1",
      price: 499,
    });
  });
});
