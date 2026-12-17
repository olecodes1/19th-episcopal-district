/**
 * /admin/reports — Statistical Reports
 * Charts and breakdowns scoped to the user's conference.
 */

import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import GenericBar from "@/components/charts/GenericBar";
import GenericPie from "@/components/charts/GenericPie";
import StatsCard from "@/components/dashboard/StatsCard";
import { Users, Church, CalendarDays, MapPin } from "lucide-react";

export const metadata: Metadata = { title: "Statistical Reports" };
export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const scope = getConferenceScope(session.user);
  const conferenceId =
    scope.kind === "conference" ? scope.conferenceId : scope.kind === "none" ? -1 : undefined;
  const conf = conferenceId != null ? { conferenceId } : {};
  const isAllConferences = conferenceId === undefined;

  const [
    totalMembers,
    totalChurches,
    totalEvents,
    totalAreas,
    componentBreakdown,
    genderBreakdown,
    conferenceBreakdown,
    conferences,
    ypdBreakdown,
    fullChurchBreakdown,
    memberRows,
    churchRows,
    topEvents,
    eventRows,
  ] = await Promise.all([
    db.member.count({ where: { deletedAt: null, ...conf } }),
    db.church.count({ where: conf }),
    db.event.count({ where: conf }),
    db.area.count({ where: conf }),
    db.member.groupBy({
      by: ["component"],
      where: { deletedAt: null, ...conf },
      _count: { component: true },
    }),
    db.member.groupBy({
      by: ["gender"],
      where: { deletedAt: null, ...conf },
      _count: { gender: true },
    }),
    db.member.groupBy({
      by: ["conferenceId"],
      where: { deletedAt: null, ...conf },
      _count: { conferenceId: true },
    }),
    db.conference.findMany({
      select: { conferenceId: true, conferenceName: true },
      orderBy: { conferenceName: "asc" },
    }),
    db.member.groupBy({
      by: ["joinedYpd"],
      where: { deletedAt: null, ...conf },
      _count: { joinedYpd: true },
    }),
    db.member.groupBy({
      by: ["fullMemberOfChurch"],
      where: { deletedAt: null, ...conf },
      _count: { fullMemberOfChurch: true },
    }),
    db.member.findMany({
      where: { deletedAt: null, ...conf },
      select: { createdAt: true },
    }),
    db.church.findMany({
      where: conf,
      select: {
        localChurchName: true,
        _count: { select: { members: { where: { deletedAt: null } } } },
      },
      orderBy: { localChurchName: "asc" },
    }),
    db.event.findMany({
      where: { ...conf, attendanceCount: { gt: 0 } },
      orderBy: { attendanceCount: "desc" },
      take: 8,
      select: { eventName: true, attendanceCount: true },
    }),
    db.event.findMany({
      where: { ...conf, eventDate: { not: null } },
      select: { eventDate: true },
    }),
  ]);

  const comp = (code: string) =>
    componentBreakdown.find((r) => r.component === code)?._count.component ?? 0;
  const gender = (g: string) =>
    genderBreakdown.find((r) => r.gender === g)?._count.gender ?? 0;
  const ypd = (v: string) =>
    ypdBreakdown.find((r) => r.joinedYpd === v)?._count.joinedYpd ?? 0;
  const fullChurch = (v: string) =>
    fullChurchBreakdown.find((r) => r.fullMemberOfChurch === v)?._count.fullMemberOfChurch ?? 0;

  const compData = [
    { name: "Mother Sunbeam", value: comp("MB") },
    { name: "Allen Stars", value: comp("AS") },
    { name: "Youth", value: comp("Y") },
    { name: "Young Adults", value: comp("YA") },
  ];
  const genderData = [
    { name: "Male", value: gender("M") },
    { name: "Female", value: gender("F") },
  ];
  const ypdData = [
    { name: "Joined YPD", value: ypd("Yes") },
    { name: "Not in YPD", value: ypd("No") },
  ];
  const fullChurchData = [
    { name: "Full Member", value: fullChurch("Yes") },
    { name: "Not Full Member", value: fullChurch("No") },
  ];
  const confName = (id: number) =>
    conferences.find((c) => c.conferenceId === id)?.conferenceName ?? `Conference ${id}`;
  const conferenceData = conferenceBreakdown.map((r) => ({
    name: r.conferenceId == null ? "Unassigned" : confName(r.conferenceId),
    value: r._count.conferenceId,
  }));

  // Members added per year (from createdAt)
  const memberYears = new Map<number, number>();
  for (const m of memberRows) {
    const y = m.createdAt.getFullYear();
    memberYears.set(y, (memberYears.get(y) ?? 0) + 1);
  }
  const membersPerYear = [...memberYears.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, value]) => ({ name: String(year), value }));

  // Churches by member count (top 8)
  const churchData = churchRows
    .map((c) => ({ name: c.localChurchName, value: c._count.members }))
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
    .map((c) => ({ name: c.name.length > 20 ? `${c.name.slice(0, 18)}…` : c.name, value: c.value }));

  const activeChurches = churchRows.filter((c) => c._count.members > 0).length;
  const churchActivityData = [
    { name: "Active", value: activeChurches },
    { name: "Inactive", value: churchRows.length - activeChurches },
  ];

  // Events per year (from eventDate)
  const eventYears = new Map<number, number>();
  for (const e of eventRows) {
    if (!e.eventDate) continue;
    const y = e.eventDate.getFullYear();
    eventYears.set(y, (eventYears.get(y) ?? 0) + 1);
  }
  const eventsPerYear = [...eventYears.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, value]) => ({ name: String(year), value }));

  const topEventsData = topEvents.map((e) => ({
    name: e.eventName.length > 24 ? `${e.eventName.slice(0, 22)}…` : e.eventName,
    value: e.attendanceCount,
  }));

  const pieCenter = { height: 170 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Statistical Reports</h1>
        <p className="text-sm text-slate-500">
          {isAllConferences
            ? "District-wide membership and event analytics."
            : "Analytics for your conference."}
        </p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard label="Total Members" value={totalMembers} icon={<Users />} color="green" />
        <StatsCard label="Churches" value={totalChurches} icon={<Church />} color="blue" subtitle={`${activeChurches} active`} />
        <StatsCard label="Events" value={totalEvents} icon={<CalendarDays />} color="yellow" />
        <StatsCard label="Areas" value={totalAreas} icon={<MapPin />} color="purple" />
      </div>

      {/* Membership breakdown */}
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-3">Membership</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div className="card p-5">
            <h3 className="font-semibold text-slate-700 mb-2">Members by Component</h3>
            <GenericBar data={compData} />
          </div>
          <div className="card p-5">
            <h3 className="font-semibold text-slate-700 mb-2">Members by Gender</h3>
            <GenericPie data={genderData} colors={["#0284c7", "#db2777"]} {...pieCenter} />
          </div>
          <div className="card p-5">
            <h3 className="font-semibold text-slate-700 mb-2">Joined YPD</h3>
            <GenericPie data={ypdData} colors={["#15803d", "#cbd5e1"]} {...pieCenter} />
          </div>
          <div className="card p-5">
            <h3 className="font-semibold text-slate-700 mb-2">Full Church Member</h3>
            <GenericPie data={fullChurchData} colors={["#0284c7", "#cbd5e1"]} {...pieCenter} />
          </div>
          {isAllConferences && conferenceData.length > 1 && (
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-2">Members by Conference</h3>
              <GenericBar data={conferenceData} />
            </div>
          )}
          {membersPerYear.length > 1 && (
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-2">Members Added per Year</h3>
              <GenericBar data={membersPerYear} colors={["#15803d"]} />
            </div>
          )}
        </div>
      </div>

      {/* Churches */}
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-3">Churches</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-5">
            <h3 className="font-semibold text-slate-700 mb-2">Church Activity</h3>
            <GenericPie data={churchActivityData} colors={["#15803d", "#cbd5e1"]} {...pieCenter} />
          </div>
          {churchData.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-2">Top Churches by YPD Members</h3>
              <GenericBar data={churchData} colors={["#0284c7"]} />
            </div>
          )}
        </div>
      </div>

      {/* Events */}
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-3">Events</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {topEventsData.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-2">Top Events by Attendance</h3>
              <GenericBar
                data={topEventsData}
                colors={["#d97706", "#0284c7", "#15803d", "#7c3aed", "#0891b2", "#db2777", "#ea580c", "#0d9488"]}
              />
            </div>
          )}
          {eventsPerYear.length > 1 && (
            <div className="card p-5">
              <h3 className="font-semibold text-slate-700 mb-2">Events per Year</h3>
              <GenericBar data={eventsPerYear} colors={["#7c3aed"]} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
