import { beforeEach, describe, expect, it, vi } from "vitest";

const pingRedisMock = vi.hoisted(() => vi.fn());
const amqpMock = vi.hoisted(() => ({
  connect: vi.fn(),
}));

vi.mock("@/lib/redis", () => ({
  pingRedis: pingRedisMock,
  default: {},
}));

vi.mock("amqplib", () => ({
  default: amqpMock,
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

describe("cart app HTTP integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pingRedisMock.mockResolvedValue("PONG");
    amqpMock.connect.mockResolvedValue({ close: vi.fn().mockResolvedValue(undefined) });
  });

  it("returns 200 on GET /health when redis and rabbitmq are up", async () => {
    const server = await startServer();
    try {
      const res = await fetch(`${server.url}/health`);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        status: "up",
        service: "cart",
        checks: { app: "up", redis: "up", rabbitmq: "up" },
      });
    } finally {
      await server.close();
    }
  });

  it("returns 503 on GET /cart/health when redis is down", async () => {
    pingRedisMock.mockRejectedValue(new Error("redis down"));
    const server = await startServer();
    try {
      const res = await fetch(`${server.url}/cart/health`);
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({
        status: "degraded",
        service: "cart",
        checks: { app: "up", redis: "down", rabbitmq: "up" },
      });
    } finally {
      await server.close();
    }
  });

  it("enforces internalOnly and returns 404 on unknown paths", async () => {
    const server = await startServer();
    try {
      const forbidden = await fetch(`${server.url}/cart/unknown`);
      expect(forbidden.status).toBe(403);

      const notFound = await fetch(`${server.url}/cart/unknown`, {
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
