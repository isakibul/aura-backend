import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  verificationCode: {
    findMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    create: vi.fn(),
  },
  refreshToken: {
    updateMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

const bcryptMock = vi.hoisted(() => ({
  genSalt: vi.fn(),
  hash: vi.fn(),
  compare: vi.fn(),
}));

const publishEmailEventMock = vi.hoisted(() => vi.fn());

const verificationServiceMock = vi.hoisted(() => ({
  generateVerificationCode: vi.fn(),
  hashVerificationCode: vi.fn(),
  compareVerificationCode: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("bcrypt", () => ({ default: bcryptMock }));
vi.mock("@/lib/queue", () => ({
  default: publishEmailEventMock,
  EMAIL_ROUTING_KEYS: {
    VERIFICATION_REQUESTED: "email.verification.requested",
  },
}));
vi.mock("@/services/verification.service", () => verificationServiceMock);

import changePassword from "@/controllers/changePassword";
import forgotPassword from "@/controllers/forgotPassword";
import resetPassword from "@/controllers/resetPassword";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

describe("auth password controllers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("forgotPassword", () => {
    it("returns generic 200 even when user does not exist", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      const res = createResponse();

      await forgotPassword(
        { body: { email: "missing@example.com" } } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(publishEmailEventMock).not.toHaveBeenCalled();
    });

    it("creates PASSWORD_RESET code and publishes email for active user", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        email: "ada@example.com",
        verified: true,
        status: "ACTIVE",
      });
      verificationServiceMock.generateVerificationCode.mockReturnValue("654321");
      verificationServiceMock.hashVerificationCode.mockResolvedValue("hashed-code");
      prismaMock.$transaction.mockImplementation(async (cb: any) =>
        cb({
          verificationCode: {
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
            create: vi.fn().mockResolvedValue({ id: "vc-1" }),
          },
        }),
      );
      publishEmailEventMock.mockResolvedValue(undefined);
      const res = createResponse();

      await forgotPassword(
        { body: { email: "ada@example.com" } } as any,
        res as any,
        vi.fn(),
      );

      expect(publishEmailEventMock).toHaveBeenCalledWith(
        "email.verification.requested",
        expect.objectContaining({
          userId: "user-1",
          recipient: "ada@example.com",
          source: "forgot_password",
        }),
      );
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe("resetPassword", () => {
    it("returns 400 when reset code does not match", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        verified: true,
        status: "ACTIVE",
      });
      prismaMock.verificationCode.findMany.mockResolvedValue([]);
      const res = createResponse();

      await resetPassword(
        {
          body: {
            email: "ada@example.com",
            code: "123456",
            newPassword: "NewPassword123!",
          },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error: "Invalid reset code" });
    });

    it("updates password and revokes refresh tokens on valid code", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        verified: true,
        status: "ACTIVE",
      });
      prismaMock.verificationCode.findMany.mockResolvedValue([
        {
          id: "vc-1",
          code: "hashed",
          expiresAt: new Date(Date.now() + 60_000),
        },
      ]);
      verificationServiceMock.compareVerificationCode.mockResolvedValue(true);
      bcryptMock.genSalt.mockResolvedValue("salt");
      bcryptMock.hash.mockResolvedValue("new-hash");
      prismaMock.$transaction.mockResolvedValue([]);
      const res = createResponse();

      await resetPassword(
        {
          body: {
            email: "ada@example.com",
            code: "123456",
            newPassword: "NewPassword123!",
          },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: "Password reset successfully",
      });
    });
  });

  describe("changePassword", () => {
    it("returns 401 when x-user-id header is missing", async () => {
      const res = createResponse();
      await changePassword(
        {
          headers: {},
          body: { currentPassword: "old", newPassword: "NewPassword123!" },
        } as any,
        res as any,
        vi.fn(),
      );
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns 401 when current password is wrong", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        password: "hashed-old",
        verified: true,
        status: "ACTIVE",
      });
      bcryptMock.compare.mockResolvedValue(false);
      const res = createResponse();

      await changePassword(
        {
          headers: { "x-user-id": "user-1" },
          body: { currentPassword: "wrong", newPassword: "NewPassword123!" },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("updates password and revokes refresh tokens on valid current password", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: "user-1",
        password: "hashed-old",
        verified: true,
        status: "ACTIVE",
      });
      bcryptMock.compare.mockResolvedValue(true);
      bcryptMock.genSalt.mockResolvedValue("salt");
      bcryptMock.hash.mockResolvedValue("hashed-new");
      prismaMock.$transaction.mockResolvedValue([]);
      const res = createResponse();

      await changePassword(
        {
          headers: { "x-user-id": "user-1" },
          body: { currentPassword: "OldPassword123!", newPassword: "NewPassword123!" },
        } as any,
        res as any,
        vi.fn(),
      );

      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: "Password changed successfully",
      });
    });
  });
});
