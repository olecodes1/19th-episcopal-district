/**
 * Unified session helper for server components and API routes.
 *
 * BetterAuth (via @neon/auth) owns identity — email, name, password.
 * Our app_users table adds the role + conferenceId for each user.
 *
 * This helper merges both into a single object so every caller gets:
 *
 *   const session = await getSession()
 *   session.user.id            — BetterAuth UUID
 *   session.user.email         — from BetterAuth
 *   session.user.name          — from BetterAuth
 *   session.user.role          — "superadmin" | "conference_admin"
 *   session.user.conferenceId  — number | null
 *
 * Returns null if no authenticated session exists.
 */

import { auth } from "@/lib/auth/server";
import { getAppUser } from "@/lib/auth/roles";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: "superadmin" | "conference_admin" | "pending";
  conferenceId: number | null;
};

export type AppSession = {
  user: SessionUser;
};

export async function getSession(): Promise<AppSession | null> {
  const { data: sessionData } = await auth.getSession();
  if (!sessionData?.user) return null;

  const { user } = sessionData;

  // Look up role + conferenceId from our app_users table.
  // If the record doesn't exist yet (e.g. a brand-new BetterAuth user who
  // hasn't been provisioned), default to conference_admin with no conference.
  const appUser = await getAppUser(user.id);

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name ?? null,
      // If no app_users row exists (un-provisioned BetterAuth user), default to
      // "pending" so every data route can gate on it rather than leaking all data.
      role: appUser?.role ?? "pending",
      conferenceId: appUser?.conferenceId ?? null,
    },
  };
}
