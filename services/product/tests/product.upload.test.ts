import { beforeEach, describe, expect, it, vi } from "vitest";

const storageMock = vi.hoisted(() => ({
  uploadProductImageBuffer: vi.fn(),
}));

vi.mock("@/lib/storage", () => ({
  MAX_IMAGE_BYTES: 5 * 1024 * 1024,
  ...storageMock,
}));

import uploadProductImage from "@/controllers/uploadProductImage";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

const headersFor = (role: string) => ({
  "x-user-id": "user-1",
  "x-user-email": "admin@example.com",
  "x-user-name": "Admin",
  "x-user-role": role,
});

describe("uploadProductImage controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    const res = createResponse();
    await uploadProductImage(
      { headers: {}, body: {} } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns 403 for non-admin users", async () => {
    const res = createResponse();
    await uploadProductImage(
      { headers: headersFor("USER"), body: {} } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("returns 400 when payload is invalid", async () => {
    const res = createResponse();
    await uploadProductImage(
      {
        headers: headersFor("ADMIN"),
        body: { contentType: "image/png" },
      } as any,
      res as any,
      vi.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("uploads image buffer for ADMIN and returns 201", async () => {
    storageMock.uploadProductImageBuffer.mockResolvedValue({
      key: "products/abc.png",
      imageUrl: "http://localhost:9100/products/products/abc.png",
    });

    const res = createResponse();
    const sampleBase64 = Buffer.from("fake-png-bytes").toString("base64");

    await uploadProductImage(
      {
        headers: headersFor("ADMIN"),
        body: {
          contentType: "image/png",
          dataBase64: `data:image/png;base64,${sampleBase64}`,
        },
      } as any,
      res as any,
      vi.fn(),
    );

    expect(storageMock.uploadProductImageBuffer).toHaveBeenCalledWith({
      buffer: Buffer.from("fake-png-bytes"),
      contentType: "image/png",
    });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      key: "products/abc.png",
      imageUrl: "http://localhost:9100/products/products/abc.png",
    });
  });
});
