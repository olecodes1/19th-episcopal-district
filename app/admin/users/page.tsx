/**
 * /admin/users — provision portal accounts (superadmin only).
 * Creates BetterAuth identities and assigns app roles + conferences.
 */

import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { listAdminUsers } from "@/lib/users";
import UsersManager from "@/components/users/UsersManager";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users" };

export default async function UsersPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");

  if (session.user.role !== "superadmin") {
    return (
      <div className="card max-w-md p-8 text-center space-y-3">
        <ShieldAlert className="mx-auto text-yellow-500" size={32} />
        <h1 className="text-xl font-bold text-gray-800">Superadmin only</h1>
        <p className="text-sm text-gray-500">
          User management is restricted to superadmin accounts.
        </p>
      </div>
    );
  }

  const [users, conferences] = await Promise.all([
    listAdminUsers(),
    db.conference.findMany({
      orderBy: { conferenceName: "asc" },
      select: { conferenceId: true, conferenceName: true },
    }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Users</h1>
        <p className="text-sm text-gray-500">
          Create accounts and assign roles. Conference admins only see their own conference&apos;s data.
        </p>
      </div>
      <UsersManager
        currentUserId={session.user.id}
        users={users.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }))}
        conferences={conferences}
      />
    </div>
  );
}
