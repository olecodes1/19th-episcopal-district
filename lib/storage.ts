/**
 * Neon S3-compatible object storage.
 * Replaces Cloudinary — uses the AWS_* env vars Neon provides.
 *
 * Usage:
 *   const url = await uploadFile(buffer, "media/photo.jpg", "image/jpeg")
 *   const url = await uploadFile(buffer, "booklets/event.pdf", "application/pdf")
 */
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import type { GetObjectCommandInput } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3 = new S3Client({
  endpoint: process.env.AWS_ENDPOINT_URL_S3!,
  region: process.env.AWS_REGION ?? "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  // Required for path-style access with Neon storage
  forcePathStyle: true,
});

const BUCKET = process.env.S3_BUCKET ?? "uploads";

/**
 * Upload a file and return its public URL.
 * @param body     File contents as Buffer or Uint8Array
 * @param key      Storage path, e.g. "media/2024/photo.jpg"
 * @param mimeType e.g. "image/jpeg", "application/pdf"
 */
export async function uploadFile(
  body: Buffer | Uint8Array,
  key: string,
  mimeType: string
): Promise<string> {
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: mimeType,
    })
  );

  // Build the public URL — Neon storage uses path-style URLs
  const endpoint = process.env.AWS_ENDPOINT_URL_S3!.replace(/\/$/, "");
  return `${endpoint}/${BUCKET}/${key}`;
}

/**
 * Delete a file by its storage key.
 */
export async function deleteFile(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

/**
 * Generate a short-lived signed URL for private file access (e.g. event booklets).
 * @param key      Storage key
 * @param ttl      Expiry in seconds (default 15 minutes)
 * @param fileName Optional download file name; forces a file download when set.
 */
export async function getSignedDownloadUrl(key: string, ttl = 900, fileName?: string): Promise<string> {
  const input: GetObjectCommandInput = { Bucket: BUCKET, Key: key };
  if (fileName) {
    const safe = fileName.replace(/[^a-zA-Z0-9._-]+/g, "-") || "download";
    input.ResponseContentDisposition = `attachment; filename="${safe}"`;
  }
  const command = new GetObjectCommand(input);
  return getSignedUrl(s3, command, { expiresIn: ttl });
}

/**
 * Extract the storage key from a full URL.
 * e.g. "https://...storage.../uploads/media/photo.jpg" → "media/photo.jpg"
 */
export function keyFromUrl(url: string): string {
  const prefix = `${process.env.AWS_ENDPOINT_URL_S3}/${BUCKET}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : url;
}

/** Allowed MIME types by category — mirrors the PHP config.php upload settings. */
export const ALLOWED_TYPES = {
  image: ["image/jpeg", "image/png", "image/gif", "image/webp"],
  video: ["video/mp4", "video/webm", "video/ogg", "video/quicktime"],
  audio: ["audio/mpeg", "audio/wav", "audio/ogg", "audio/mp4"],
  document: ["application/pdf"],
};

export type MediaCategory = keyof typeof ALLOWED_TYPES;

export function getMediaCategory(mimeType: string): MediaCategory | null {
  for (const [cat, types] of Object.entries(ALLOWED_TYPES)) {
    if (types.includes(mimeType)) return cat as MediaCategory;
  }
  return null;
}
