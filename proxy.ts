/**
 * Next.js 16 route protection — proxy.ts (replaces middleware.ts).
 *
 * Neon Auth middleware protects every route by default and already allows
 * the auth API (/api/auth/*) and auth views (/auth/*) for signed-out users.
 * publicRoutes lists only the extra pages that must stay open.
 */
import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/auth/sign-in",
  publicRoutes: [
    "/",
    "/login",
    "/api/health",
  ],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|19thDistrict.png).*)"],
};
