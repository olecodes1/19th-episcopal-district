/**
 * Next.js 16 route protection — proxy.ts (replaces middleware.ts).
 *
 * Protects all /admin/* routes and redirects unauthenticated users to sign-in.
 * Public routes (landing, public dashboard, events, etc.) are listed below.
 */
import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/auth/sign-in",
  publicRoutes: [
    "/",
    "/about",
    "/events",
    "/churches",
    "/areas",
    "/conferences",
    "/history",
    "/stories",
    "/media",
    "/api/health",
  ],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|19thDistrict.png).*)"],
};
