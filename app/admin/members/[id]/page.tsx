/**
 * /admin/members/[id] — Edit member form
 */

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import { notFound, redirect } from "next/navigation";
import MemberForm from "@/components/members/MemberForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit Member" };

export default async function EditMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const { id: idStr } = await params;
  const id = parseInt(idStr);
  if (!Number.isFinite(id)) notFound();

  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") redirect("/admin");

  const member = await db.member.findFirst({
    where: {
      memberId: id,
      deletedAt: null,
      ...(scope.kind === "conference" && { conferenceId: scope.conferenceId }),
    },
  });
  if (!member) notFound();

  // conference_admin only needs their own conference's lookups.
  const formScope =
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
    db.area.findMany({ where: formScope, orderBy: { areaName: "asc" } }),
    db.church.findMany({ where: formScope, orderBy: { localChurchName: "asc" } }),
  ]);

  const defaultValues: Record<string, unknown> = {
    name: member.name,
    surnameName: member.surnameName,
    conferenceId: member.conferenceId != null ? String(member.conferenceId) : "",
    areaId: member.areaId != null ? String(member.areaId) : "",
    churchId: member.churchId != null ? String(member.churchId) : "",
    memberNo: member.memberNo ?? "",
    gender: member.gender ?? "",
    dob: member.dob ? member.dob.toISOString().slice(0, 10) : "",
    currentStatus: member.currentStatus,
    occupationalStatus: member.occupationalStatus ?? "",
    component: member.component ?? "",
    joinedYpd: member.joinedYpd ?? "",
    fullMemberOfChurch: member.fullMemberOfChurch ?? "",
    eligibleToVoteConference: member.eligibleToVoteConference,
    eligibleToVoteEpiscopal: member.eligibleToVoteEpiscopal,
    robbed: member.robbed,
    yearRobbed: member.yearRobbed != null ? String(member.yearRobbed) : "",
    contact: member.contact ?? "",
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Edit Member</h1>
      <MemberForm
        conferences={conferences}
        areas={areas}
        churches={churches}
        userRole={session.user.role}
        userConferenceId={session.user.conferenceId}
        defaultValues={defaultValues}
        memberId={member.memberId}
      />
    </div>
  );
}
