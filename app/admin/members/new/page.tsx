/**
 * /admin/members/new — Add member form
 * Replicates forms/add_member.php
 */

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import MemberForm from "@/components/members/MemberForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Add Member" };

export default async function NewMemberPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;
  if (session.user.role === "conference_admin" && session.user.conferenceId == null) {
    redirect("/admin");
  }

  // conference_admin only needs their own conference's lookups.
  const confScope =
    session.user.role === "conference_admin" && session.user.conferenceId != null
      ? { conferenceId: session.user.conferenceId }
      : {};

  const [conferences, areas, churches] = await Promise.all([
    session.user.role === "superadmin"
      ? db.conference.findMany({ orderBy: { conferenceName: "asc" } })
      : db.conference.findMany({
          where: { conferenceId: session.user.conferenceId ?? -1 },
          orderBy: { conferenceName: "asc" },
        }),
    db.area.findMany({ where: confScope, orderBy: { areaName: "asc" } }),
    db.church.findMany({ where: confScope, orderBy: { localChurchName: "asc" } }),
  ]);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Add Member</h1>
      <MemberForm
        conferences={conferences}
        areas={areas}
        churches={churches}
        userRole={session.user.role}
        userConferenceId={session.user.conferenceId}
      />
    </div>
  );
}
