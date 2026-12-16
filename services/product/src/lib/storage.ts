import { randomUUID } from "crypto";
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  MINIO_ACCESS_KEY,
  MINIO_BUCKET,
  MINIO_ENDPOINT,
  MINIO_PUBLIC_URL,
  MINIO_SECRET_KEY,
} from "@/config";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

const s3 = new S3Client({
  region: "us-east-1",
  endpoint: MINIO_ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: MINIO_ACCESS_KEY,
    secretAccessKey: MINIO_SECRET_KEY,
  },
});

let bucketReady = false;

const ensurePublicBucket = async () => {
  if (bucketReady) return;

  try {
    await s3.send(new HeadBucketCommand({ Bucket: MINIO_BUCKET }));
  } catch {
    await s3.send(new CreateBucketCommand({ Bucket: MINIO_BUCKET }));
  }

  const publicReadPolicy = JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: { AWS: ["*"] },
        Action: ["s3:GetObject"],
        Resource: [`arn:aws:s3:::${MINIO_BUCKET}/*`],
      },
    ],
  });

  await s3.send(
    new PutBucketPolicyCommand({
      Bucket: MINIO_BUCKET,
      Policy: publicReadPolicy,
    }),
  );

  bucketReady = true;
};

export const uploadProductImageBuffer = async ({
  buffer,
  contentType,
}: {
  buffer: Buffer;
  contentType: string;
}) => {
  const ext = ALLOWED_MIME_TYPES[contentType];
  if (!ext) {
    throw new Error("Unsupported image type. Use JPEG, PNG, WebP, or GIF.");
  }

  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error("Image must be between 1 byte and 5MB.");
  }

  await ensurePublicBucket();

  const key = `${Date.now()}-${randomUUID()}.${ext}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: MINIO_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }),
  );

  const baseUrl = MINIO_PUBLIC_URL.replace(/\/$/, "");
  return {
    key,
    imageUrl: `${baseUrl}/${MINIO_BUCKET}/${key}`,
  };
};
