import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({ $queryRaw: vi.fn() }));
const assertQueueMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/lib/queue", () => ({
  default: vi.fn(),
  assertQueueConnection: assertQueueMock,
  ORDER_ROUTING_KEYS: {
    SEND_EMAIL: "email.order_confirmation.requested",
    CLEAR_CART: "cart.clear.requested",
  },
}));

import { INTERNAL_GATEWAY_SECRET } from "@/config";
import { createApp } from "@/app";

const startServer = () =>
  new Promise<{ url: string; close: () => Promise<void> }>((resolve) => {
    const app = createApp();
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

describe("order app HTTP integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$queryRaw.mockResolvedValue([1]);
    assertQueueMock.mockResolvedValue(undefined);
  });

  it("returns 200 on GET /health when database and rabbitmq are up", async () => {
    const server = await startServer();
    try {
      const res = await fetch(`${server.url}/health`);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        status: "up",
        service: "order",
        checks: { app: "up", database: "up", rabbitmq: "up" },
      });
    } finally {
      await server.close();
    }
  });

  it("returns 503 on GET /orders/health when rabbitmq is down", async () => {
    assertQueueMock.mockRejectedValue(new Error("rabbit down"));
    const server = await startServer();
    try {
      const res = await fetch(`${server.url}/orders/health`);
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({
        status: "degraded",
        service: "order",
        checks: { app: "up", database: "up", rabbitmq: "down" },
      });
    } finally {
      await server.close();
    }
  });

  it("enforces internalOnly and returns 404 on unknown paths", async () => {
    const server = await startServer();
    try {
      const forbidden = await fetch(`${server.url}/orders/unknown/path`);
      expect(forbidden.status).toBe(403);

      const notFound = await fetch(`${server.url}/orders/unknown/path`, {
        headers: { "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET },
      });
      expect(notFound.status).toBe(404);
      const body = (await notFound.json()) as { error: { code: string } };
      expect(body.error.code).toBe("NOT_FOUND");
    } finally {
      await server.close();
    }
  });
});
