/**
 * Prisma client singleton.
 *
 * Next.js hot-reloads in dev, which would create a new PrismaClient on
 * every file save and exhaust the connection pool. The global singleton
 * pattern keeps one client alive across reloads.
 *
 * In production there is no hot-reload, so a plain `new PrismaClient()`
 * is fine — but the singleton is harmless there too.
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
