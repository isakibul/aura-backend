import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { MAX_IMAGE_BYTES, uploadProductImageBuffer } from "@/lib/storage";
import { UploadImageSchema } from "../product.schema";

const matchesImageMagicBytes = (
  buf: Buffer,
  contentType: "image/jpeg" | "image/png" | "image/webp" | "image/gif",
): boolean => {
  if (buf.length < 12) return false;
  switch (contentType) {
    case "image/jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case "image/png":
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case "image/gif":
      return (
        buf[0] === 0x47 &&
        buf[1] === 0x49 &&
        buf[2] === 0x46 &&
        buf[3] === 0x38
      );
    case "image/webp":
      return (
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    default:
      return false;
  }
};

export const uploadProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdmin(user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsed = UploadImageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.message });
    }

    const cleanBase64 = parsed.data.dataBase64.replace(
      /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
      "",
    );
    const buffer = Buffer.from(cleanBase64, "base64");

    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      return res
        .status(400)
        .json({ message: "Image must be between 1 byte and 5MB." });
    }

    if (!matchesImageMagicBytes(buffer, parsed.data.contentType)) {
      return res.status(400).json({
        message: "Uploaded file content does not match declared image type.",
      });
    }

    const uploaded = await uploadProductImageBuffer({
      buffer,
      contentType: parsed.data.contentType,
    });

    return res.status(201).json(uploaded);
  } catch (error) {
    next(error);
  }
};
