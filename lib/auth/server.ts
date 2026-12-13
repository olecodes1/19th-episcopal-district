/**
 * Neon Managed BetterAuth — server-side instance.
 *
 * Usage in Server Components, API routes, Server Actions:
 *   import { auth } from "@/lib/auth/server"
 *   const { data: session } = await auth.getSession()
 *
 * session.user contains: id, email, name, image (from neon_auth schema)
 * For role + conferenceId, call getAppUser(session.user.id)
 */
import { createNeonAuth } from "@neon/auth/next/server";

export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
  },
});
