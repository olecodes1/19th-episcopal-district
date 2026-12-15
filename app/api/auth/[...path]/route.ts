/**
 * BetterAuth API proxy — handles all /api/auth/* requests.
 * Catches sign-in, session refresh, OAuth callbacks, password
 * changes, and every other Better Auth endpoint.
 *
 * The folder is named [...path] (not [...nextauth]) to match the proxy.ts
 * middleware's public-route skip pattern.
 *
 * Handlers are created on the first request, not at import time, so
 * `next build` works without Neon Auth env vars.
 *
 * Self sign-up is disabled — accounts are provisioned by a superadmin
 * from /admin/users, which calls the admin API server-side.
 */
import { getAuth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

type AuthHandlers = ReturnType<ReturnType<typeof getAuth>["handler"]>;
type HandlerContext = Parameters<AuthHandlers["GET"]>[1];

let handlers: AuthHandlers | null = null;

function getHandlers(): AuthHandlers {
  if (!handlers) handlers = getAuth().handler();
  return handlers;
}

function isSignUp(path: string[] | undefined): boolean {
  return path?.[0] === "sign-up";
}

function signUpDisabled(): Response {
  return Response.json(
    { ok: false, message: "Self sign-up is disabled. Contact an administrator." },
    { status: 403 }
  );
}

export function GET(request: Request, context: HandlerContext) {
  return getHandlers().GET(request, context);
}

export async function POST(request: Request, context: HandlerContext) {
  const { params } = context;
  const resolved = params ? await params : undefined;
  if (isSignUp(resolved?.path)) return signUpDisabled();
  return getHandlers().POST(request, context);
}

export function PUT(request: Request, context: HandlerContext) {
  return getHandlers().PUT(request, context);
}

export function PATCH(request: Request, context: HandlerContext) {
  return getHandlers().PATCH(request, context);
}

export function DELETE(request: Request, context: HandlerContext) {
  return getHandlers().DELETE(request, context);
}
