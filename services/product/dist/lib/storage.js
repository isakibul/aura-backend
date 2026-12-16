"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadProductImageBuffer = exports.MAX_IMAGE_BYTES = void 0;
const crypto_1 = require("crypto");
const client_s3_1 = require("@aws-sdk/client-s3");
const config_1 = require("../config");
const ALLOWED_MIME_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
};
exports.MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const s3 = new client_s3_1.S3Client({
    region: "us-east-1",
    endpoint: config_1.MINIO_ENDPOINT,
    forcePathStyle: true,
    credentials: {
        accessKeyId: config_1.MINIO_ACCESS_KEY,
        secretAccessKey: config_1.MINIO_SECRET_KEY,
    },
});
let bucketReady = false;
const ensurePublicBucket = async () => {
    if (bucketReady)
        return;
    try {
        await s3.send(new client_s3_1.HeadBucketCommand({ Bucket: config_1.MINIO_BUCKET }));
    }
    catch {
        await s3.send(new client_s3_1.CreateBucketCommand({ Bucket: config_1.MINIO_BUCKET }));
    }
    const publicReadPolicy = JSON.stringify({
        Version: "2012-10-17",
        Statement: [
            {
                Effect: "Allow",
                Principal: { AWS: ["*"] },
                Action: ["s3:GetObject"],
                Resource: [`arn:aws:s3:::${config_1.MINIO_BUCKET}/*`],
            },
        ],
    });
    await s3.send(new client_s3_1.PutBucketPolicyCommand({
        Bucket: config_1.MINIO_BUCKET,
        Policy: publicReadPolicy,
    }));
    bucketReady = true;
};
const uploadProductImageBuffer = async ({ buffer, contentType, }) => {
    const ext = ALLOWED_MIME_TYPES[contentType];
    if (!ext) {
        throw new Error("Unsupported image type. Use JPEG, PNG, WebP, or GIF.");
    }
    if (buffer.length === 0 || buffer.length > exports.MAX_IMAGE_BYTES) {
        throw new Error("Image must be between 1 byte and 5MB.");
    }
    await ensurePublicBucket();
    const key = `${Date.now()}-${(0, crypto_1.randomUUID)()}.${ext}`;
    await s3.send(new client_s3_1.PutObjectCommand({
        Bucket: config_1.MINIO_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
    }));
    const baseUrl = config_1.MINIO_PUBLIC_URL.replace(/\/$/, "");
    return {
        key,
        imageUrl: `${baseUrl}/${config_1.MINIO_BUCKET}/${key}`,
    };
};
exports.uploadProductImageBuffer = uploadProductImageBuffer;
//# sourceMappingURL=storage.js.map