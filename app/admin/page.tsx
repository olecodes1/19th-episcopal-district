/**
 * Admin Dashboard — /admin
 * Mirrors index.php: stats cards, component/gender charts, quick actions.
 */

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import { redirect } from "next/navigation";
import StatsCard from "@/components/dashboard/StatsCard";
import GenericBar from "@/components/charts/GenericBar";
import GenericPie from "@/components/charts/GenericPie";
import Link from "next/link";
import { Users, Church, MapPin, Layers, CalendarDays, BarChart3, Image as ImageIcon, BookOpen, UserPlus, PlusCircle } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

async function getDashboardData(conferenceId?: number) {
  const conf = conferenceId != null ? { conferenceId } : {};
  const [ 
    totalMembers,
    totalEvents,
    totalAreas,
    totalConfs,
    componentBreakdown,
    genderBreakdown,
    ypdBreakdown,
    fullChurchBreakdown,
    latestMedia,
    latestStories,
    topEvent,
    bottomEvent,
    conferenceBreakdown,
    conferences,
    topEvents,
  ] = await Promise.all([
    db.member.count({ where: { deletedAt: null, ...conf } }),
    db.event.count({ where: conf }),
    db.area.count({ where: conf }),
    db.conference.count(),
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
      by: ["joinedYpd"],
      where: { deletedAt: null, ...conf },
      _count: { joinedYpd: true },
    }),
    db.member.groupBy({
      by: ["fullMemberOfChurch"],
      where: { deletedAt: null, ...conf },
      _count: { fullMemberOfChurch: true },
    }),
    db.mediaItem.findMany({
      where: { deletedAt: null },
      orderBy: { uploadedAt: "desc" },
      take: 3,
      select: { title: true, mediaType: true, uploadedAt: true },
    }),
    db.storyPage.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { title: true, slug: true, status: true },
    }),
    db.event.findFirst({
      where: conf,
      orderBy: { attendanceCount: "desc" },
      select: { eventName: true, attendanceCount: true },
    }),
    db.event.findFirst({
      where: conf,
      orderBy: { attendanceCount: "asc" },
      select: { eventName: true, attendanceCount: true },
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
    db.event.findMany({
      where: { ...conf, attendanceCount: { gt: 0 } },
      orderBy: { attendanceCount: "desc" },
      take: 6,
      select: { eventName: true, attendanceCount: true, eventDate: true },
    }),
  ]);

  // Church active/inactive counts
  const allChurches = await db.church.findMany({
    where: conf,
    select: { churchId: true, _count: { select: { members: { where: { deletedAt: null } } } } },
  });
  const activeChurches = allChurches.filter((c) => c._count.members >= 1).length;
  const inactiveChurches = allChurches.filter((c) => c._count.members === 0).length;

  return {
    totalMembers, totalEvents, totalAreas, totalConfs,
    activeChurches, inactiveChurches,
    componentBreakdown, genderBreakdown,
    ypdBreakdown, fullChurchBreakdown,
    latestMedia, latestStories,
    topEvent, bottomEvent,
    conferenceBreakdown, conferences, topEvents,
  };
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const scope = getConferenceScope(session.user);
  const conferenceId =
    scope.kind === "conference" ? scope.conferenceId : scope.kind === "none" ? -1 : undefined;
  const d = await getDashboardData(conferenceId);

  const comp = (code: string) =>
    d.componentBreakdown.find((r) => r.component === code)?._count.component ?? 0;
  const gender = (g: string) =>
    d.genderBreakdown.find((r) => r.gender === g)?._count.gender ?? 0;
  const ypd = (v: string) =>
    d.ypdBreakdown.find((r) => r.joinedYpd === v)?._count.joinedYpd ?? 0;
  const fullChurch = (v: string) =>
    d.fullChurchBreakdown.find((r) => r.fullMemberOfChurch === v)?._count.fullMemberOfChurch ?? 0;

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
  const confName = (id: number) =>
    d.conferences.find((c) => c.conferenceId === id)?.conferenceName ?? `#${id}`;
  const conferenceData = d.conferenceBreakdown.map((r) => ({
    name: r.conferenceId == null ? "Unassigned" : confName(r.conferenceId),
    value: r._count.conferenceId,
  }));
  const topEventsData = d.topEvents.map((e) => ({
    name: e.eventName.length > 22 ? `${e.eventName.slice(0, 20)}…` : e.eventName,
    value: e.attendanceCount,
  }));
  const isAllConferences = conferenceId === undefined;
  const hasCharts = d.totalMembers > 0 || d.totalEvents > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Dashboard Overview</h1>
        <p className="text-sm text-gray-500">
          19th Episcopal District — Young People&apos;s and Children&apos;s Division
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard label="Total Members" value={d.totalMembers} icon={<Users />} color="green" />
        <StatsCard label="Active Churches" value={d.activeChurches} icon={<Church />} color="blue" subtitle="≥1 YPD member" />
        <Link href="/admin/churches?activity=inactive">
          <StatsCard label="Inactive Churches" value={d.inactiveChurches} icon={<Church />} color="yellow" subtitle="0 YPD members" />
        </Link>
        <StatsCard label="Areas" value={d.totalAreas} icon={<MapPin />} color="purple" />
        <StatsCard label="Conferences" value={d.totalConfs} icon={<Layers />} color="cyan" />
        <StatsCard label="Events" value={d.totalEvents} icon={<CalendarDays />} color="red" />
      </div>

      {/* Charts + Quick actions row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Component breakdown */}
        <div className="card p-5 lg:col-span-1">
          <h2 className="font-semibold text-gray-700 mb-4">Members by Component</h2>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {[
              { code: "MB", label: "Mother Sunbeam", color: "text-blue-600" },
              { code: "AS", label: "Allen Stars", color: "text-green-600" },
              { code: "Y", label: "Youth", color: "text-yellow-600" },
              { code: "YA", label: "Young Adults", color: "text-cyan-600" },
            ].map((c) => (
              <div key={c.code} className="text-center">
                <div className={`text-2xl font-bold ${c.color}`}>{comp(c.code)}</div>
                <div className="text-xs text-gray-500">{c.label}</div>
              </div>
            ))}
          </div>
          <GenericBar data={compData} height={140} />
        </div>

        {/* Gender chart */}
        <div className="card p-5">
          <h2 className="font-semibold text-slate-700 mb-2">Members by Gender</h2>
          <GenericPie data={genderData} height={170} colors={["#0284c7", "#db2777"]} />
        </div>

        {/* Quick actions */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-700 mb-4">Quick Actions</h2>
          <div className="flex flex-col gap-2">
            {[
              { href: "/admin/members", label: "Members", icon: <Users size={14} /> },
              { href: "/admin/areas", label: "Areas", icon: <MapPin size={14} /> },
              { href: "/admin/churches", label: "Churches", icon: <Church size={14} /> },
              { href: "/admin/events", label: "Events", icon: <CalendarDays size={14} /> },
              { href: "/admin/reports", label: "Reports", icon: <BarChart3 size={14} /> },
              { href: "/admin/media", label: "Media & History", icon: <ImageIcon size={14} /> },
            ].map((a) => (
              <Link key={a.href} href={a.href} className="btn-secondary text-xs py-1.5 justify-start">
                {a.icon} {a.label}
              </Link>
            ))}
            <hr className="my-1" />
            <Link href="/admin/members/new" className="btn-primary text-xs py-1.5 justify-start">
              <UserPlus size={14} /> Add Member
            </Link>
            <Link href="/admin/events/new" className="btn-primary text-xs py-1.5 justify-start">
              <PlusCircle size={14} /> Add Event
            </Link>
          </div>
        </div>
      </div>

      {/* Second chart row: conferences + event attendance */}
      {(isAllConferences || topEventsData.length > 0) && hasCharts && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {isAllConferences && conferenceData.length > 1 && (
            <div className="card p-5">
              <h2 className="font-semibold text-slate-700 mb-2">Members by Conference</h2>
              <GenericBar data={conferenceData} height={190} />
            </div>
          )}
          {topEventsData.length > 0 && (
            <div className="card p-5">
              <h2 className="font-semibold text-slate-700 mb-2">Top Events by Attendance</h2>
              <GenericBar
                data={topEventsData}
                height={190}
                colors={["#d97706", "#0284c7", "#15803d", "#7c3aed", "#0891b2", "#db2777"]}
              />
            </div>
          )}
        </div>
      )}

      {/* Media + Stories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        <div className="card p-5">
          <h2 className="font-semibold text-gray-700 mb-3">Latest Media</h2>
          {d.latestMedia.length === 0 ? (
            <p className="text-sm text-gray-400">No media uploads yet.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {d.latestMedia.map((m) => (
                <li key={m.title} className="flex items-center gap-2">
                  <ImageIcon size={12} className="text-gray-400" />
                  <span className="font-medium">{m.title}</span>
                  <span className="text-gray-400 text-xs">({m.mediaType})</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-gray-700 mb-3">Latest Stories</h2>
          {d.latestStories.length === 0 ? (
            <p className="text-sm text-gray-400">No stories yet.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {d.latestStories.map((s) => (
                <li key={s.slug} className="flex items-center gap-2">
                  <BookOpen size={12} className="text-gray-400" />
                  <Link href={`/admin/history/stories/${s.slug}`} className="font-medium hover:text-green-600">
                    {s.title}
                  </Link>
                  <span className={s.status === "published" ? "badge-green" : "badge-gray"}>
                    {s.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* YPD + Full Church member stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-700 mb-2">Joined YPD</h2>
          <GenericPie
            data={[
              { name: "Yes", value: ypd("Yes") },
              { name: "No / Unknown", value: ypd("No") },
            ]}
            height={180}
            colors={["#15803d", "#cbd5e1"]}
          />
        </div>
        <div className="card p-5">
          <h2 className="font-semibold text-slate-700 mb-2">Full Church Member</h2>
          <GenericPie
            data={[
              { name: "Yes", value: fullChurch("Yes") },
              { name: "No / Unknown", value: fullChurch("No") },
            ]}
            height={180}
            colors={["#0284c7", "#cbd5e1"]}
          />
        </div>
      </div>
    </div>
  );
}
