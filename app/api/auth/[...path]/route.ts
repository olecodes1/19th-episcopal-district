/**
 * BetterAuth API proxy — handles all /api/auth/* requests.
 * Catches sign-in, sign-up, session refresh, OAuth callbacks, password
 * changes, and every other Better Auth endpoint.
 *
 * The folder is named [...path] (not [...nextauth]) to match the proxy.ts
 * middleware's public-route skip pattern.
 */
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();
