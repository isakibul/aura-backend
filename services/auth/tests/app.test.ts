import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
}));

const amqpMock = vi.hoisted(() => ({
  connect: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

vi.mock("amqplib", () => ({
  default: amqpMock,
}));

vi.mock("@/middlewares/rateLimit", () => ({
  createRateLimiter: () => (_req: any, _res: any, next: any) => next(),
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

describe("auth app HTTP integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$queryRaw.mockResolvedValue([1]);
    amqpMock.connect.mockResolvedValue({ close: vi.fn().mockResolvedValue(undefined) });
  });

  it("returns 200 on GET /health when database and rabbitmq are up", async () => {
    const server = await startServer();
    try {
      const res = await fetch(`${server.url}/health`);
      expect(res.status).toBe(200);
      expect(res.headers.get("x-request-id")).toBeTruthy();
      expect(await res.json()).toEqual({
        status: "up",
        service: "auth",
        checks: { app: "up", database: "up", rabbitmq: "up" },
      });
    } finally {
      await server.close();
    }
  });

  it("returns 503 on GET /auth/health when database check fails", async () => {
    prismaMock.$queryRaw.mockRejectedValue(new Error("db down"));
    const server = await startServer();
    try {
      const res = await fetch(`${server.url}/auth/health`);
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({
        status: "degraded",
        service: "auth",
        checks: { app: "up", database: "down", rabbitmq: "up" },
      });
    } finally {
      await server.close();
    }
  });

  it("rejects requests without internal gateway secret with 403", async () => {
    const server = await startServer();
    try {
      const res = await fetch(`${server.url}/auth/unknown`);
      expect(res.status).toBe(403);
    } finally {
      await server.close();
    }
  });

  it("returns 404 JSON error on unknown route with internal secret", async () => {
    const server = await startServer();
    try {
      const res = await fetch(`${server.url}/auth/unknown`, {
        headers: { "x-internal-gateway-secret": INTERNAL_GATEWAY_SECRET },
      });
      expect(res.status).toBe(404);
      const body = (await res.json()) as { error: { code: string; message: string; requestId: string } };
      expect(body.error.code).toBe("NOT_FOUND");
      expect(body.error.message).toBe("Not Found");
      expect(body.error.requestId).toBeTruthy();
    } finally {
      await server.close();
    }
  });
});
