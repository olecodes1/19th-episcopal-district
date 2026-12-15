/**
 * /api/users — admin user management (superadmin only).
 *
 * BetterAuth owns identity (neon_auth."user"); app_users owns the app role
 * and conference assignment. Both are kept in sync here:
 *   app role "superadmin"        → BetterAuth role "admin"
 *   app role "conference_admin"  → BetterAuth role "user"
 *
 * The BetterAuth admin role is what allows auth.admin.* calls to succeed —
 * they run with the caller's session, so only users whose neon_auth role is
 * "admin" can provision accounts through this API.
 */
import { getSession } from "@/lib/auth";
import { adminApi } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { upsertAppUser, type AppRole } from "@/lib/auth/roles";
import { createUserSchema } from "@/lib/validations";
import {
  ok, created, unauthorized, forbidden, badRequest, serverError, withErrorHandler,
} from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";
import { listAdminUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

function requireSuperadmin(session: { user: { role: string } } | null) {
  if (!session) return unauthorized();
  if (session.user.role !== "superadmin") return forbidden("Only superadmins can manage users.");
  return null;
}

/** neon_auth role that corresponds to an app role. */
function authRoleFor(appRole: AppRole): string {
  return appRole === "superadmin" ? "admin" : "user";
}

export const GET = withErrorHandler(async () => {
  const session = await getSession();
  const denied = requireSuperadmin(session);
  if (denied) return denied;

  const users = await listAdminUsers();
  return ok({ users });
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  const denied = requireSuperadmin(session);
  if (denied) return denied;

  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  const { name, email, password, role, conferenceId } = parsed.data;

  if (role === "conference_admin" && conferenceId == null) {
    return badRequest("A conference is required for conference admins.");
  }

  const conference = conferenceId != null
    ? await db.conference.findUnique({ where: { conferenceId } })
    : null;
  if (conferenceId != null && !conference) {
    return badRequest("Conference not found.");
  }

  const admin = adminApi();

  // Create the BetterAuth identity (password is hashed upstream).
  const result = await admin.createUser({
    email,
    password,
    name,
    role: authRoleFor(role),
  });

  if (result.error) {
    return badRequest(result.error.message ?? "Could not create the account.");
  }

  const createdUser = result.data?.user;
  if (!createdUser?.id) {
    console.error("[POST /api/users] createUser returned no user", result.data);
    return serverError("Account created but the user id could not be read.");
  }

  // If BetterAuth didn't apply the requested role, set it explicitly.
  if (role === "superadmin") {
    await admin.setRole({ userId: createdUser.id, role: "admin" });
  }

  await upsertAppUser(
    createdUser.id,
    role as AppRole,
    role === "superadmin" ? null : conferenceId ?? null
  );

  await auditLog(
    fromRequest(req, session!.user, "CREATE_USER", `user_id=${createdUser.id} role=${role}`)
  );

  return created({
    id: createdUser.id,
    email,
    name,
    role,
    conferenceId: role === "superadmin" ? null : conferenceId ?? null,
  });
});
