/**
 * /api/users/[id] — update or delete an admin user (superadmin only).
 *
 * PATCH updates the app_users role/conference and optionally the BetterAuth
 * profile (name, password). The BetterAuth role is kept in sync so only
 * superadmins can call the admin API.
 * DELETE removes both the BetterAuth identity and the app_users row.
 */
import { getSession } from "@/lib/auth";
import { adminApi } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { getAppUser, upsertAppUser } from "@/lib/auth/roles";
import { updateUserSchema } from "@/lib/validations";
import {
  ok, noContent, unauthorized, forbidden, badRequest, notFound, withErrorHandler,
} from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";
import { authUserExists } from "@/lib/users";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function authRoleFor(role: string): string {
  return role === "superadmin" ? "admin" : "user";
}

export const PATCH = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role !== "superadmin") return forbidden("Only superadmins can manage users.");

  const { id } = await (ctx as Ctx).params;
  const isSelf = id === session.user.id;

  const body = await req.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  const { name, role, conferenceId, password } = parsed.data;
  const existing = await getAppUser(id);

  // Users without an app_users row are "pending" — they can be provisioned
  // here, but a role must be assigned.
  if (!existing) {
    if (!(await authUserExists(id))) return notFound("User not found.");
    if (!role) return badRequest("A role is required to provision this user.");
  }

  const currentRole = existing?.role ?? "pending";
  const currentConferenceId = existing?.conferenceId ?? null;

  // A superadmin cannot demote themselves — that could lock everyone out.
  if (isSelf && role && role !== "superadmin") {
    return badRequest("You cannot change your own role.");
  }

  const nextRole = role ?? currentRole;
  if (nextRole === "pending") {
    return badRequest("A role is required to provision this user.");
  }
  if (nextRole === "conference_admin") {
    const nextConferenceId =
      conferenceId !== undefined ? conferenceId : currentConferenceId;
    if (nextConferenceId == null) {
      return badRequest("A conference is required for conference admins.");
    }
    if (conferenceId != null) {
      const conference = await db.conference.findUnique({ where: { conferenceId } });
      if (!conference) return badRequest("Conference not found.");
    }
  }

  const admin = adminApi();

  // Profile updates go through the BetterAuth admin API.
  if (name) {
    const res = await admin.updateUser({ userId: id, data: { name } });
    if (res.error) return badRequest(res.error.message ?? "Could not update name.");
  }
  if (password) {
    const res = await admin.setUserPassword({ userId: id, newPassword: password });
    if (res.error) return badRequest(res.error.message ?? "Could not set password.");
  }

  // Keep the BetterAuth role in sync with the app role.
  if (role && role !== currentRole) {
    const res = await admin.setRole({ userId: id, role: authRoleFor(role) });
    if (res.error) return badRequest(res.error.message ?? "Could not update role.");
  }

  const updated = await upsertAppUser(
    id,
    nextRole,
    nextRole === "superadmin" ? null : (conferenceId !== undefined ? conferenceId : currentConferenceId)
  );

  await auditLog(
    fromRequest(req, session.user, "UPDATE_USER", `user_id=${id} role=${updated.role}`)
  );

  return ok({ id: updated.id, role: updated.role, conferenceId: updated.conferenceId });
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role !== "superadmin") return forbidden("Only superadmins can manage users.");

  const { id } = await (ctx as Ctx).params;
  if (id === session.user.id) {
    return badRequest("You cannot delete your own account.");
  }

  // Pending users have no app_users row — that's fine, delete anyway.
  if (!(await getAppUser(id)) && !(await authUserExists(id))) {
    return notFound("User not found.");
  }

  const res = await adminApi().removeUser({ userId: id });
  if (res.error) return badRequest(res.error.message ?? "Could not delete user.");

  await db.appUser.delete({ where: { id } }).catch(() => {});

  await auditLog(fromRequest(req, session.user, "DELETE_USER", `user_id=${id}`));
  return noContent();
});
