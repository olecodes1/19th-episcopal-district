/**
 * Next.js 16 route protection — proxy.ts (replaces middleware.ts).
 *
 * Neon Auth middleware protects every route by default and already allows
 * the auth API (/api/auth/*) and auth views (/auth/*) for signed-out users.
 * publicRoutes lists only the extra pages that must stay open.
 *
 * The middleware is created on the first request, not at import time, so
 * `next build` works without Neon Auth env vars.
 */
import { getAuth } from "@/lib/auth/server";

type NeonAuthMiddleware = ReturnType<
  ReturnType<typeof getAuth>["middleware"]
>;

let middleware: NeonAuthMiddleware | null = null;

function getMiddleware(): NeonAuthMiddleware {
  if (!middleware) {
    middleware = getAuth().middleware({
      loginUrl: "/auth/sign-in",
      publicRoutes: [
        "/",
        "/login",
        "/about",
        "/events",
        "/booklets",
        "/history",
        "/district",
        "/records",
        "/churches",
        "/api/health",
      ],
    });
  }
  return middleware;
}

export default function proxy(
  request: Parameters<NeonAuthMiddleware>[0]
): ReturnType<NeonAuthMiddleware> {
  return getMiddleware()(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|19thDistrict.png).*)"],
};
