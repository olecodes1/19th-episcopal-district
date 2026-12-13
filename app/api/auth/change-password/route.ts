/**
 * POST /api/auth/change-password
 *
 * Delegates to BetterAuth's built-in changePassword endpoint.
 * BetterAuth owns the password hash in neon_auth schema — we must not
 * touch it directly. This route validates the payload and forwards the
 * call, then writes an audit log entry.
 */
import { auth } from "@/lib/auth/server";
import { getSession } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validations";
import { ok, unauthorized, badRequest, serverError, withErrorHandler } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await req.json();
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success)
    return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  const { currentPassword, newPassword } = parsed.data;

  // BetterAuth handles the hash comparison and update.
  const result = await auth.changePassword({
    currentPassword,
    newPassword,
    revokeOtherSessions: false,
  });

  if (result.error) {
    // Better Auth returns a typed error — surface its message to the client.
    return badRequest(result.error.message ?? "Failed to change password.");
  }

  await auditLog(
    fromRequest(req, session.user, "CHANGE_PASSWORD", `user_id=${session.user.id}`)
  );

  return ok({ message: "Password changed successfully." });
});
