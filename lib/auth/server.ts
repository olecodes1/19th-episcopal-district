/**
 * Neon Managed BetterAuth — server-side instance.
 *
 * Created on first use, not at import time, so `next build` can collect route
 * metadata on machines without Neon Auth env vars (for example Vercel builds).
 *
 * Usage in Server Components, API routes, Server Actions:
 *   import { auth } from "@/lib/auth/server"
 *   const { data: session } = await auth.getSession()
 *
 * session.user contains: id, email, name, image (from neon_auth schema)
 * For role + conferenceId, call getAppUser(session.user.id)
 */
import { createNeonAuth } from "@neon/auth/next/server";

type NeonAuthInstance = ReturnType<typeof createNeonAuth>;

let cached: NeonAuthInstance | null = null;

export function getAuth(): NeonAuthInstance {
  if (cached) return cached;

  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) {
    throw new Error(
      "Missing Neon Auth config: set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET."
    );
  }

  cached = createNeonAuth({
    baseUrl,
    cookies: { secret },
  });
  return cached;
}

/**
 * Lazy proxy so existing `auth.getSession()` / `auth.changePassword()` calls
 * keep working without touching env vars at module load.
 */
export const auth = new Proxy({} as NeonAuthInstance, {
  get(_target, prop) {
    const instance = getAuth();
    const value = Reflect.get(instance, prop);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
