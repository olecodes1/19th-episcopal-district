"use client";
/**
 * Neon Managed BetterAuth — client-side instance.
 *
 * Usage in React client components:
 *   import { authClient } from "@/lib/auth/client"
 *   const { data: session } = authClient.useSession()
 */
import { createAuthClient } from "@neon/auth/next";

export const authClient = createAuthClient();
