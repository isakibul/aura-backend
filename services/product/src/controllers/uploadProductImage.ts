import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { MAX_IMAGE_BYTES, uploadProductImageBuffer } from "@/lib/storage";
import { NextFunction, Request, Response } from "express";
import { z } from "zod";

const UploadImageSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  dataBase64: z.string().min(1),
});

const uploadProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await getAuthenticatedUser(req);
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

    const uploaded = await uploadProductImageBuffer({
      buffer,
      contentType: parsed.data.contentType,
    });

    return res.status(201).json(uploaded);
  } catch (error) {
    next(error);
  }
};

export default uploadProductImage;
