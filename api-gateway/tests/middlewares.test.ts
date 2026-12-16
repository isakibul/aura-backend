import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMock = vi.hoisted(() => ({
  post: vi.fn(),
  isAxiosError: vi.fn(),
}));

vi.mock("axios", () => ({
  default: axiosMock,
}));

import middlewares from "@/middlewares";

const createResponse = () => ({
  locals: {} as Record<string, unknown>,
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

describe("custom-gateway auth middleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when authorization header is missing", async () => {
    const req = { headers: {}, ip: "127.0.0.1" } as any;
    const res = createResponse();
    const next = vi.fn();

    await middlewares.auth(req, res as any, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorized" });
    expect(next).not.toHaveBeenCalled();
  });

  it("verifies bearer token against auth service and populates res.locals.user", async () => {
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

    const req = {
      headers: {
        authorization: "Bearer valid-jwt",
        "user-agent": "vitest",
      },
      ip: "127.0.0.1",
    } as any;
    const res = createResponse();
    const next = vi.fn();

    await middlewares.auth(req, res as any, next);

    expect(axiosMock.post).toHaveBeenCalledWith(
      expect.stringContaining("/auth/verify-token"),
      { accessToken: "valid-jwt" },
      expect.objectContaining({
        headers: expect.objectContaining({
          "x-internal-gateway-secret": expect.any(String),
        }),
      }),
    );
    expect(res.locals.user).toEqual({
      id: "user-1",
      email: "ada@example.com",
      name: "Ada",
      role: "USER",
    });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("returns 401 when auth service rejects the token", async () => {
    axiosMock.post.mockRejectedValue(new Error("Invalid token"));
    axiosMock.isAxiosError.mockReturnValue(false);

    const req = {
      headers: { authorization: "Bearer bad-jwt" },
      ip: "127.0.0.1",
    } as any;
    const res = createResponse();
    const next = vi.fn();

    await middlewares.auth(req, res as any, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorized" });
    expect(next).not.toHaveBeenCalled();
  });
});
