/**
 * Server-side audit logger — replaces the PHP file-based audit.log.
 * Writes to the `audit_logs` table so logs survive deployments and are queryable.
 */

import { db } from "@/lib/db";

interface AuditEntry {
  action: string;
  detail?: string;
  username?: string;
  role?: string;
  ipAddress?: string;
  method?: string;
  path?: string;
}

export async function auditLog(entry: AuditEntry): Promise<void> {
  try {
    await db.auditLog.create({ data: entry });
  } catch (err) {
    // Audit failures must not crash the main request.
    console.error("[audit] Failed to write audit log:", err);
  }
}

/**
 * Build an AuditEntry from a Next.js Request + session user.
 *
 * BetterAuth users have `email` (not `username`); we store email in the
 * `username` column of audit_logs so the existing schema keeps working.
 *
 * Usage:
 *   auditLog(fromRequest(req, session.user, "DELETE_MEMBER", "member_id=5"))
 */
export function fromRequest(
  req: Request,
  user: { email?: string; name?: string | null; role?: string } | null,
  action: string,
  detail?: string
): AuditEntry {
  const url = new URL(req.url);
  return {
    action,
    detail,
    username: user?.email ?? user?.name ?? undefined,
    role: user?.role,
    ipAddress:
      req.headers.get("x-forwarded-for") ??
      req.headers.get("x-real-ip") ??
      undefined,
    method: req.method,
    path: url.pathname + url.search,
  };
}
