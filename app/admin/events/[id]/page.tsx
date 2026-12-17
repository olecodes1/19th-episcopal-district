import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import BreakdownManager from "@/components/events/BreakdownManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Event Details" };

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const { id } = await params;
  const eventId = parseInt(id);
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") redirect("/admin/events");

  const event = await db.event.findUnique({
    where: { eventId },
    include: {
      conference: { select: { conferenceName: true } },
      breakdowns: {
        include: { church: { select: { localChurchName: true, conferenceId: true, areaId: true } } },
        orderBy: { attendanceCount: "desc" },
      },
    },
  });
  if (!event) notFound();
  if (scope.kind === "conference" && event.conferenceId !== scope.conferenceId) notFound();

  const [conferences, areas, churches] = await Promise.all([
    db.conference.findMany({ select: { conferenceId: true, conferenceName: true }, orderBy: { conferenceName: "asc" } }),
    db.area.findMany({
      where: scope.kind === "conference" ? { conferenceId: scope.conferenceId } : {},
      select: { areaId: true, areaName: true, conferenceId: true },
      orderBy: { areaName: "asc" },
    }),
    db.church.findMany({
      where: scope.kind === "conference" ? { conferenceId: scope.conferenceId } : {},
      select: { churchId: true, localChurchName: true, conferenceId: true },
      orderBy: { localChurchName: "asc" },
    }),
  ]);

  const dateStr = event.eventDate
    ? new Date(event.eventDate).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : "Date not set";

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link href="/admin/events" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-700 mb-2">
          <ArrowLeft size={14} /> Back to Events
        </Link>
        <h1 className="text-2xl font-bold text-slate-800">{event.eventName}</h1>
        <p className="text-sm text-slate-500">
          {dateStr} · {event.location ?? "No location"} · {event.conference?.conferenceName ?? "District wide"} ·{" "}
          <span className="font-semibold text-slate-700">{event.attendanceCount.toLocaleString()} attendees</span>
        </p>
        {event.description && <p className="text-sm text-slate-600 mt-2">{event.description}</p>}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-3">Attendance Breakdown</h2>
        <BreakdownManager
          eventId={event.eventId}
          breakdowns={event.breakdowns}
          conferences={conferences}
          areas={areas}
          churches={churches}
          canChooseConference={scope.kind === "all"}
          userConferenceId={scope.kind === "conference" ? scope.conferenceId : null}
        />
      </div>
    </div>
  );
}
