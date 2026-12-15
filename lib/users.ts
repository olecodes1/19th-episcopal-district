/**
 * User listing — joins BetterAuth identities (neon_auth."user") with our
 * app_users role assignments and conference names.
 */
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";

export interface AdminUserRow {
  id: string;
  email: string;
  name: string | null;
  authRole: string | null;
  banned: boolean | null;
  createdAt: Date;
  appRole: string | null;
  conferenceId: number | null;
  conferenceName: string | null;
}

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  return db.$queryRaw<AdminUserRow[]>(Prisma.sql`
    SELECT
      u.id,
      u.email,
      u.name,
      u.role AS "authRole",
      u.banned,
      u."createdAt" AS "createdAt",
      a.role AS "appRole",
      a.conference_id AS "conferenceId",
      c.conference_name AS "conferenceName"
    FROM neon_auth."user" u
    LEFT JOIN app_users a ON a.id = u.id::text
    LEFT JOIN conferences c ON c.conference_id = a.conference_id
    ORDER BY u."createdAt" DESC
  `);
}

/** True if a BetterAuth identity exists for this user id. */
export async function authUserExists(id: string): Promise<boolean> {
  const rows = await db.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT id FROM neon_auth."user" WHERE id = ${id}::uuid LIMIT 1
  `);
  return rows.length > 0;
}
