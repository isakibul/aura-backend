import express from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMock = vi.hoisted(() => {
  const fn = vi.fn() as ReturnType<typeof vi.fn> & {
    post: ReturnType<typeof vi.fn>;
    isAxiosError: ReturnType<typeof vi.fn>;
  };
  fn.post = vi.fn();
  fn.isAxiosError = vi.fn();
  return fn;
});

vi.mock("axios", () => ({
  default: axiosMock,
}));

import { configureRoutes, getMiddlewares } from "@/utils";

const startServer = (app: express.Express) =>
  new Promise<{ url: string; close: () => Promise<void> }>((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        throw new Error("Unexpected server address");
      }
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });

describe("custom-gateway route utils", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws on unknown middleware names", () => {
    expect(() => getMiddlewares(["nonexistent" as any])).toThrow(
      "Unknown middleware: nonexistent",
    );
  });

  it("forwards public routes with query params and x-cart-session-id", async () => {
    axiosMock.mockResolvedValue({
      status: 200,
      headers: { "x-cart-session-id": "sess-2" },
      data: { data: [{ id: "prod-1" }] },
    });

    const app = express();
    app.use(express.json());
    configureRoutes(app);

    const server = await startServer(app);
    try {
      const response = await fetch(`${server.url}/api/products?page=2`, {
        headers: { "x-cart-session-id": "sess-1" },
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("x-cart-session-id")).toBe("sess-2");
      expect(await response.json()).toEqual({ data: [{ id: "prod-1" }] });
      expect(axiosMock).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "get",
          url: "http://localhost:4001/products",
          params: { page: "2" },
          headers: expect.objectContaining({
            "x-cart-session-id": "sess-1",
            "x-internal-gateway-secret": expect.any(String),
          }),
        }),
      );
    } finally {
      await server.close();
    }
  });

  it("injects x-user-* headers on protected routes and substitutes path params", async () => {
    axiosMock.post.mockResolvedValue({
      data: {
        user: {
          id: "user-1",
          email: "ada@example.com",
          name: "Ada",
          role: "ADMIN",
        },
      },
    });
    axiosMock.mockResolvedValue({
      status: 200,
      headers: {},
      data: { id: "ord-42" },
    });

    const app = express();
    app.use(express.json());
    configureRoutes(app);

    const server = await startServer(app);
    try {
      const response = await fetch(`${server.url}/api/orders/ord-42`, {
        headers: { authorization: "Bearer valid-token" },
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ id: "ord-42" });
      expect(axiosMock).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "get",
          url: "http://localhost:4007/orders/ord-42",
          headers: expect.objectContaining({
            "x-user-id": "user-1",
            "x-user-email": "ada@example.com",
            "x-user-name": "Ada",
            "x-user-role": "ADMIN",
          }),
        }),
      );
    } finally {
      await server.close();
    }
  });

  it("propagates upstream axios error status and message", async () => {
    axiosMock.post.mockResolvedValue({
      data: {
        user: {
          id: "user-1",
          email: "ada@example.com",
          name: "Ada",
          role: "USER",
        },
      },
    });
    axiosMock.isAxiosError.mockReturnValue(true);
    axiosMock.mockRejectedValue({
      message: "Request failed",
      response: {
        status: 404,
        data: { message: "Order not found" },
      },
    });

    const app = express();
    app.use(express.json());
    configureRoutes(app);

    const server = await startServer(app);
    try {
      const response = await fetch(`${server.url}/api/orders/missing`, {
        headers: { authorization: "Bearer valid-token" },
      });

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        message: "Order not found",
        details: { message: "Order not found" },
      });
    } finally {
      await server.close();
    }
  });
});
