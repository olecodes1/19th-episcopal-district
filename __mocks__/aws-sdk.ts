/**
 * Manual mock for @aws-sdk/* packages.
 *
 * Jest can't transform the AWS SDK's ESM-only bundles under CommonJS.
 * This stub satisfies every import our code makes from @aws-sdk so the
 * pure-logic helpers (keyFromUrl, ALLOWED_TYPES) can be tested without
 * a real S3 connection.
 *
 * Integration tests that actually upload/download use the real SDK at
 * runtime — they're run manually against a live Neon storage bucket.
 */

export const S3Client = jest.fn().mockImplementation(() => ({
  send: jest.fn().mockResolvedValue({}),
}));

export const PutObjectCommand    = jest.fn();
export const DeleteObjectCommand = jest.fn();
export const GetObjectCommand    = jest.fn();

// @aws-sdk/s3-request-presigner
export const getSignedUrl = jest.fn().mockResolvedValue("https://signed-url.example.com/test");
