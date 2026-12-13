/**
 * Tests for lib/storage.ts
 *
 * keyFromUrl and ALLOWED_TYPES are pure functions — no S3 calls needed.
 * The upload/delete/presign functions require real credentials and are
 * covered by manual integration testing instead.
 */

import { keyFromUrl, ALLOWED_TYPES } from "@/lib/storage";

// Set dummy env so the module loads without throwing
process.env.AWS_ENDPOINT_URL_S3 = "https://storage.example.neon.tech";
process.env.S3_BUCKET = "uploads";

describe("keyFromUrl", () => {
  const endpoint = "https://storage.example.neon.tech";
  const bucket   = "uploads";

  it("strips the endpoint + bucket prefix and returns the key", () => {
    const url = `${endpoint}/${bucket}/media/photo.jpg`;
    expect(keyFromUrl(url)).toBe("media/photo.jpg");
  });

  it("handles nested paths correctly", () => {
    const url = `${endpoint}/${bucket}/events/2024/booklet.pdf`;
    expect(keyFromUrl(url)).toBe("events/2024/booklet.pdf");
  });

  it("returns the input unchanged when it does not start with the prefix", () => {
    // Already a key (no host prefix)
    expect(keyFromUrl("media/photo.jpg")).toBe("media/photo.jpg");
  });

  it("handles a URL without a trailing slash after the bucket", () => {
    const url = `${endpoint}/${bucket}/file.mp4`;
    expect(keyFromUrl(url)).toBe("file.mp4");
  });
});

describe("ALLOWED_TYPES", () => {
  it("image category includes jpeg, png, gif, webp", () => {
    expect(ALLOWED_TYPES.image).toContain("image/jpeg");
    expect(ALLOWED_TYPES.image).toContain("image/png");
    expect(ALLOWED_TYPES.image).toContain("image/gif");
    expect(ALLOWED_TYPES.image).toContain("image/webp");
  });

  it("video category includes mp4", () => {
    expect(ALLOWED_TYPES.video).toContain("video/mp4");
  });

  it("audio category includes mpeg", () => {
    expect(ALLOWED_TYPES.audio).toContain("audio/mpeg");
  });

  it("document category includes pdf", () => {
    expect(ALLOWED_TYPES.document).toContain("application/pdf");
  });

  it("covers all four categories", () => {
    expect(Object.keys(ALLOWED_TYPES)).toEqual(
      expect.arrayContaining(["image", "video", "audio", "document"])
    );
  });
});
