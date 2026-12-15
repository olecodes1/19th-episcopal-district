/**
 * Shared API route helpers — consistent JSON response shapes and
 * error handling for all route.ts files.
 */

import { NextResponse } from "next/server";
import { ZodError } from "zod";

// ─── Standard response shapes ─────────────────────────────────

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function created<T>(data: T) {
  return ok(data, 201);
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

export function badRequest(message: string, errors?: unknown) {
  return NextResponse.json(
    { ok: false, message, errors },
    { status: 400 }
  );
}

export function unauthorized(message = "Not authenticated") {
  return NextResponse.json({ ok: false, message }, { status: 401 });
}

export function forbidden(message = "Insufficient permissions") {
  return NextResponse.json({ ok: false, message }, { status: 403 });
}

/**
 * Returns 403 when the session user has role "pending" (authenticated but not
 * yet provisioned in app_users). Call this at the top of every data route.
 */
export function pendingForbidden() {
  return forbidden("Your account is pending administrator approval.");
}

export function notFound(message = "Not found") {
  return NextResponse.json({ ok: false, message }, { status: 404 });
}

export function serverError(message = "Internal server error") {
  return NextResponse.json({ ok: false, message }, { status: 500 });
}

// ─── Error handler ────────────────────────────────────────────

/**
 * Wraps an async route handler to catch and format common errors.
 * Zod validation errors become 400. Everything else becomes 500.
 */
export function withErrorHandler(
  handler: (req: Request, ctx?: unknown) => Promise<Response>
) {
  return async (req: Request, ctx?: unknown): Promise<Response> => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof ZodError) {
        return badRequest("Validation failed", err.flatten().fieldErrors);
      }
      console.error("[API Error]", err);
      return serverError();
    }
  };
}

// ─── Pagination helper ────────────────────────────────────────

export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export function paginate(
  total: number,
  page: number,
  perPage: number
): { skip: number; take: number; meta: PaginationMeta } {
  const skip = (page - 1) * perPage;
  return {
    skip,
    take: perPage,
    meta: {
      page,
      perPage,
      total,
      totalPages: Math.ceil(total / perPage),
    },
  };
}
