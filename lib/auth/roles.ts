/**
 * Role helpers — work with the app_users table that sits alongside
 * the neon_auth schema. BetterAuth owns identity; we own roles.
 */
import { db } from "@/lib/db";

export type AppRole = "superadmin" | "conference_admin";

export interface AppUser {
  id: string;
  role: AppRole;
  conferenceId: number | null;
}

/** Fetch the role record for a BetterAuth user ID. Returns null if not found. */
export async function getAppUser(betterAuthUserId: string): Promise<AppUser | null> {
  const record = await db.appUser.findUnique({
    where: { id: betterAuthUserId },
  });
  if (!record) return null;
  return {
    id: record.id,
    role: record.role as AppRole,
    conferenceId: record.conferenceId,
  };
}

/** Create or update the role record for a user. */
export async function upsertAppUser(
  betterAuthUserId: string,
  role: AppRole,
  conferenceId?: number | null
): Promise<AppUser> {
  const record = await db.appUser.upsert({
    where: { id: betterAuthUserId },
    update: { role, conferenceId: conferenceId ?? null },
    create: { id: betterAuthUserId, role, conferenceId: conferenceId ?? null },
  });
  return { id: record.id, role: record.role as AppRole, conferenceId: record.conferenceId };
}

/** True if the user can manage the given conference. */
export function canManageConference(user: AppUser, conferenceId: number): boolean {
  if (user.role === "superadmin") return true;
  return user.role === "conference_admin" && user.conferenceId === conferenceId;
}
