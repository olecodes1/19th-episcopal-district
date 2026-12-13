import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client"],
  images: {
    remotePatterns: [
      {
        // Neon S3-compatible object storage
        protocol: "https",
        hostname: "br-square-king-aw8al317.storage.c-12.us-east-1.aws.neon.tech",
        pathname: "/**",
      },
    ],
  },
  // turbopack.rules is dev-only — do not add it here, it breaks the
  // production build on Vercel which uses webpack, not Turbopack.
};

export default nextConfig;
