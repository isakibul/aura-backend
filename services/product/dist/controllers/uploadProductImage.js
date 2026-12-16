"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_1 = require("../lib/auth");
const storage_1 = require("../lib/storage");
const zod_1 = require("zod");
const UploadImageSchema = zod_1.z.object({
    contentType: zod_1.z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
    dataBase64: zod_1.z.string().min(1),
});
const uploadProductImage = async (req, res, next) => {
    try {
        const user = await (0, auth_1.getAuthenticatedUser)(req);
        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (!(0, auth_1.isAdmin)(user)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        const parsed = UploadImageSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ error: parsed.error.message });
        }
        const cleanBase64 = parsed.data.dataBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
        const buffer = Buffer.from(cleanBase64, "base64");
        if (buffer.length === 0 || buffer.length > storage_1.MAX_IMAGE_BYTES) {
            return res
                .status(400)
                .json({ message: "Image must be between 1 byte and 5MB." });
        }
        const uploaded = await (0, storage_1.uploadProductImageBuffer)({
            buffer,
            contentType: parsed.data.contentType,
        });
        return res.status(201).json(uploaded);
    }
    catch (error) {
        next(error);
    }
};
exports.default = uploadProductImage;
//# sourceMappingURL=uploadProductImage.js.map