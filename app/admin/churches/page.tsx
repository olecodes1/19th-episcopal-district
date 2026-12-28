import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import ChurchesManager from "@/components/churches/ChurchesManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Churches" };

interface SearchParams {
  activity?: string;
}

export default async function ChurchesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const sp = await searchParams;
  const activity = sp.activity === "active" || sp.activity === "inactive" ? sp.activity : undefined;

  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-800">Churches</h1>
        <div className="card p-8 text-center text-slate-400">Your account is not assigned to a conference.</div>
      </div>
    );
  }

  const confWhere = scope.kind === "conference" ? { conferenceId: scope.conferenceId } : {};

  const [churches, conferences, areas] = await Promise.all([
    db.church.findMany({
      where: {
        ...confWhere,
        ...(activity === "active" && { members: { some: { deletedAt: null } } }),
        ...(activity === "inactive" && { members: { none: { deletedAt: null } } }),
      },
      orderBy: { localChurchName: "asc" },
      include: {
        conference: { select: { conferenceName: true } },
        area: { select: { areaName: true } },
        _count: { select: { members: { where: { deletedAt: null } } } },
      },
    }),
    db.conference.findMany({ select: { conferenceId: true, conferenceName: true }, orderBy: { conferenceName: "asc" } }),
    db.area.findMany({
      where: confWhere,
      select: { areaId: true, areaName: true, conferenceId: true },
      orderBy: { areaName: "asc" },
    }),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Churches</h1>
          <p className="text-sm text-slate-500">Local churches with YPD presence.</p>
        </div>
        <div className="flex gap-2">
          {[
            { v: undefined, label: "All" },
            { v: "active", label: "Active" },
            { v: "inactive", label: "Inactive" },
          ].map((o) => (
            <a
              key={o.label}
              href={o.v ? `/admin/churches?activity=${o.v}` : "/admin/churches"}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activity === o.v ? "bg-brand-700 " +
                    "text-white" : "bg-white border " +
                    "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {o.label}
            </a>
          ))}
        </div>
      </div>
      <ChurchesManager
        churches={churches}
        conferences={conferences}
        areas={areas}
        canChooseConference={scope.kind === "all"}
        userConferenceId={scope.kind === "conference" ? scope.conferenceId : null}
      />
    </div>
  );
}
