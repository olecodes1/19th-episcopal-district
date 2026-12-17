import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import AreasManager from "@/components/areas/AreasManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Areas" };

export default async function AreasPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const scope = getConferenceScope(session.user);
  const where = scope.kind === "conference" ? { conferenceId: scope.conferenceId } : {};
  if (scope.kind === "none") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-800">Areas</h1>
        <div className="card p-8 text-center text-slate-400">Your account is not assigned to a conference.</div>
      </div>
    );
  }

  const [areas, conferences] = await Promise.all([
    db.area.findMany({
      where,
      orderBy: [{ conferenceId: "asc" }, { areaName: "asc" }],
      include: {
        conference: { select: { conferenceName: true } },
        _count: { select: { members: { where: { deletedAt: null } }, churches: true } },
      },
    }),
    db.conference.findMany({ select: { conferenceId: true, conferenceName: true }, orderBy: { conferenceName: "asc" } }),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Areas</h1>
        <p className="text-sm text-slate-500">YPD areas grouped under each conference.</p>
      </div>
      <AreasManager
        areas={areas}
        conferences={conferences}
        canChooseConference={scope.kind === "all"}
        userConferenceId={scope.kind === "conference" ? scope.conferenceId : null}
      />
    </div>
  );
}
