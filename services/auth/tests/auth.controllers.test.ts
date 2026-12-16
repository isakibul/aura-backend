import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  verificationCode: {
    create: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  loginHistory: {
    create: vi.fn(),
  },
  refreshToken: {
    findUnique: vi.fn(),
    updateMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

const bcryptMock = vi.hoisted(() => ({
  genSalt: vi.fn(),
  hash: vi.fn(),
  compare: vi.fn(),
}));

const axiosMock = vi.hoisted(() => ({
  post: vi.fn(),
}));

const publishEmailEventMock = vi.hoisted(() => vi.fn());

const tokenServiceMock = vi.hoisted(() => ({
  createTokenPair: vi.fn(),
  hashRefreshToken: vi.fn(),
  revokeRefreshToken: vi.fn(),
}));

const verificationServiceMock = vi.hoisted(() => ({
  generateVerificationCode: vi.fn(),
  hashVerificationCode: vi.fn(),
  compareVerificationCode: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("bcrypt", () => ({ default: bcryptMock }));
vi.mock("axios", () => ({ default: axiosMock }));
vi.mock("@/lib/queue", () => ({
  default: publishEmailEventMock,
  EMAIL_ROUTING_KEYS: {
    VERIFICATION_REQUESTED: "email.verification.requested",
    VERIFICATION_SUCCESS_REQUESTED: "email.verification_success.requested",
  },
}));
vi.mock("@/services/token.service", () => tokenServiceMock);
vi.mock("@/services/verification.service", () => verificationServiceMock);

import login from "@/controllers/login";
import logout from "@/controllers/logout";
import refreshToken from "@/controllers/refreshToken";
import register from "@/controllers/register";
import resendVerification from "@/controllers/resendVerification";
import verifyEmail from "@/controllers/verifyEmail";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

const VALID_REFRESH_TOKEN = "a".repeat(64);

describe("auth controllers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("register", () => {
    it("returns 400 on invalid registration payload", async () => {
      const res = createResponse();
      const next = vi.fn();

      await register({ body: { email: "bad" } } as any, res as any, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    });

    it("returns generic 200 when email already exists (anti-enumeration)", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: "user-1" });
      const res = createResponse();

      await register(
        {
          body: {
            name: "Ada",
            email: "ada@example.com",
            password: "Password123!",
          },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message:
          "If this email is eligible, a verification message will be sent shortly.",
      });
    });

    it("creates user, calls user service, and publishes verification email on 201", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      bcryptMock.genSalt.mockResolvedValue("salt");
      bcryptMock.hash.mockResolvedValue("hashed-pw");
      verificationServiceMock.generateVerificationCode.mockReturnValue("123456");
      verificationServiceMock.hashVerificationCode.mockResolvedValue("hashed-code");
      prismaMock.$transaction.mockImplementation(async (cb: any) =>
        cb({
          user: {
            create: vi.fn().mockResolvedValue({
              id: "user-1",
              email: "ada@example.com",
              name: "Ada",
              role: "USER",
              status: "PENDING",
              verified: false,
            }),
          },
          verificationCode: {
            create: vi.fn().mockResolvedValue({ id: "vc-1" }),
          },
        }),
      );
      axiosMock.post.mockResolvedValue({ status: 201 });
      publishEmailEventMock.mockResolvedValue(undefined);

      const res = createResponse();

      await register(
        {
          body: {
            name: "Ada",
            email: "ada@example.com",
            password: "Password123!",
          },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(axiosMock.post).toHaveBeenCalledWith(
        expect.stringContaining("/users"),
        { authUserId: "user-1", name: "Ada", email: "ada@example.com" },
        expect.any(Object),
      );
      expect(publishEmailEventMock).toHaveBeenCalledWith(
        "email.verification.requested",
        expect.objectContaining({
          userId: "user-1",
          recipient: "ada@example.com",
        }),
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  describe("login", () => {
    it("returns 401 when user is not found", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      const res = createResponse();

      await login(
        {
          headers: {},
          ip: "127.0.0.1",
          body: { email: "ada@example.com", password: "Password123!" },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ message: "Invalid credentials" });
    });

    it("returns 401 and records FAILED attempt on wrong password", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        password: "hashed",
        verified: true,
        status: "ACTIVE",
      });
      bcryptMock.compare.mockResolvedValue(false);
      const res = createResponse();

      await login(
        {
          headers: {},
          ip: "127.0.0.1",
          body: { email: "ada@example.com", password: "WrongPassword" },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(prismaMock.loginHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ userId: "user-1", attempt: "FAILED" }),
      });
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns 403 when user is unverified", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        password: "hashed",
        verified: false,
        status: "PENDING",
      });
      bcryptMock.compare.mockResolvedValue(true);
      const res = createResponse();

      await login(
        {
          headers: {},
          ip: "127.0.0.1",
          body: { email: "ada@example.com", password: "Password123!" },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        message: "Account is not available",
      });
    });

    it("returns 200 with tokens and records SUCCESS attempt", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        email: "ada@example.com",
        name: "Ada",
        role: "USER",
        password: "hashed",
        verified: true,
        status: "ACTIVE",
      });
      bcryptMock.compare.mockResolvedValue(true);
      tokenServiceMock.createTokenPair.mockResolvedValue({
        accessToken: "access-1",
        refreshToken: "refresh-1",
      });
      const res = createResponse();

      await login(
        {
          headers: { "user-agent": "vitest" },
          ip: "127.0.0.1",
          body: { email: "ada@example.com", password: "Password123!" },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(prismaMock.loginHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ userId: "user-1", attempt: "SUCCESS" }),
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        accessToken: "access-1",
        refreshToken: "refresh-1",
      });
    });
  });

  describe("logout", () => {
    it("returns 400 when refreshToken is missing", async () => {
      const res = createResponse();

      await logout({ body: {} } as any, res as any, vi.fn());

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("revokes refresh token and returns 200", async () => {
      tokenServiceMock.revokeRefreshToken.mockResolvedValue(undefined);
      const res = createResponse();

      await logout(
        { body: { refreshToken: VALID_REFRESH_TOKEN } } as any,
        res as any,
        vi.fn(),
      );

      expect(tokenServiceMock.revokeRefreshToken).toHaveBeenCalledWith(
        VALID_REFRESH_TOKEN,
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: "Logged out successfully",
      });
    });
  });

  describe("refreshToken", () => {
    it("returns 401 when refresh token is invalid or revoked", async () => {
      tokenServiceMock.hashRefreshToken.mockReturnValue("hash-1");
      prismaMock.$transaction.mockImplementation(async (cb: any) =>
        cb({
          refreshToken: {
            findUnique: vi.fn().mockResolvedValue(null),
          },
        }),
      );
      const res = createResponse();

      await refreshToken(
        { body: { refreshToken: VALID_REFRESH_TOKEN } } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: "Invalid refresh token",
      });
    });

    it("rotates refresh token and returns 200 with new token pair", async () => {
      tokenServiceMock.hashRefreshToken.mockReturnValue("hash-1");
      tokenServiceMock.createTokenPair.mockResolvedValue({
        accessToken: "access-2",
        refreshToken: "refresh-2",
      });
      prismaMock.$transaction.mockImplementation(async (cb: any) =>
        cb({
          refreshToken: {
            findUnique: vi.fn().mockResolvedValue({
              id: "rt-1",
              revokedAt: null,
              expiresAt: new Date(Date.now() + 60_000),
              user: {
                id: "user-1",
                email: "ada@example.com",
                name: "Ada",
                role: "USER",
                verified: true,
                status: "ACTIVE",
              },
            }),
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
        }),
      );
      const res = createResponse();

      await refreshToken(
        { body: { refreshToken: VALID_REFRESH_TOKEN } } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        accessToken: "access-2",
        refreshToken: "refresh-2",
      });
    });
  });

  describe("verifyEmail", () => {
    it("returns 404 when user is not found", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      const res = createResponse();

      await verifyEmail(
        { body: { email: "ada@example.com", code: "123456" } } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns 400 when verification code is expired", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        email: "ada@example.com",
        verified: false,
        status: "PENDING",
      });
      prismaMock.verificationCode.findMany.mockResolvedValue([
        {
          id: "vc-1",
          code: "hashed",
          expiresAt: new Date(Date.now() - 10_000),
        },
      ]);
      verificationServiceMock.compareVerificationCode.mockResolvedValue(true);
      const res = createResponse();

      await verifyEmail(
        { body: { email: "ada@example.com", code: "123456" } } as any,
        res as any,
        vi.fn(),
      );

      expect(prismaMock.verificationCode.update).toHaveBeenCalledWith({
        where: { id: "vc-1" },
        data: { status: "EXPIRED" },
      });
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: "Verification code expired",
      });
    });

    it("activates user and publishes verification success email on 200", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        name: "Ada",
        email: "ada@example.com",
        verified: false,
        status: "PENDING",
      });
      prismaMock.verificationCode.findMany.mockResolvedValue([
        {
          id: "vc-1",
          code: "hashed",
          expiresAt: new Date(Date.now() + 60_000),
        },
      ]);
      verificationServiceMock.compareVerificationCode.mockResolvedValue(true);
      prismaMock.$transaction.mockResolvedValue([]);
      publishEmailEventMock.mockResolvedValue(undefined);
      const res = createResponse();

      await verifyEmail(
        { body: { email: "ada@example.com", code: "123456" } } as any,
        res as any,
        vi.fn(),
      );

      expect(publishEmailEventMock).toHaveBeenCalledWith(
        "email.verification_success.requested",
        expect.objectContaining({
          userId: "user-1",
          recipient: "ada@example.com",
        }),
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: "Email verified successfully",
      });
    });
  });

  describe("resendVerification", () => {
    it("returns 404 when user is not found", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      const res = createResponse();

      await resendVerification(
        { body: { email: "ada@example.com" } } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns 200 if email is already verified", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        verified: true,
        status: "ACTIVE",
      });
      const res = createResponse();

      await resendVerification(
        { body: { email: "ada@example.com" } } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: "Email already verified",
      });
    });

    it("expires old codes, creates a new one, and publishes verification email", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        name: "Ada",
        email: "ada@example.com",
        verified: false,
        status: "PENDING",
      });
      verificationServiceMock.generateVerificationCode.mockReturnValue("654321");
      verificationServiceMock.hashVerificationCode.mockResolvedValue("hashed-new");
      prismaMock.$transaction.mockImplementation(async (cb: any) =>
        cb({
          verificationCode: {
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
            create: vi.fn().mockResolvedValue({ id: "vc-2" }),
          },
        }),
      );
      publishEmailEventMock.mockResolvedValue(undefined);
      const res = createResponse();

      await resendVerification(
        { body: { email: "ada@example.com" } } as any,
        res as any,
        vi.fn(),
      );

      expect(publishEmailEventMock).toHaveBeenCalledWith(
        "email.verification.requested",
        expect.objectContaining({
          userId: "user-1",
          recipient: "ada@example.com",
        }),
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: "Verification email sent",
      });
    });
  });
});
