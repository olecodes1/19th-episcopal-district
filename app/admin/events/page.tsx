import { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import EventsManager from "@/components/events/EventsManager";
import Pagination from "@/components/shared/Pagination";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Events" };

const PER_PAGE = 20;

interface SearchParams {
  page?: string;
  conferenceId?: string;
}

export default async function EventsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1") || 1);
  const requestedConferenceId = sp.conferenceId ? parseInt(sp.conferenceId) : null;
  const scope = getConferenceScope(session.user, requestedConferenceId);
  if (scope.kind === "none") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-800">Events</h1>
        <div className="card p-8 text-center text-slate-400">Your account is not assigned to a conference.</div>
      </div>
    );
  }

  const where: Prisma.EventWhereInput =
    scope.kind === "conference" ? { conferenceId: scope.conferenceId } : {};

  const [total, events, conferences] = await Promise.all([
    db.event.count({ where }),
    db.event.findMany({
      where,
      orderBy: { eventDate: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: {
        conference: { select: { conferenceName: true } },
        _count: { select: { breakdowns: true } },
      },
    }),
    db.conference.findMany({ select: { conferenceId: true, conferenceName: true }, orderBy: { conferenceName: "asc" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Events</h1>
        <p className="text-sm text-slate-500">District and conference events with attendance records.</p>
      </div>
      <EventsManager
        events={events.map((e) => ({ ...e, eventDate: e.eventDate?.toISOString() ?? null }))}
        conferences={conferences}
        canChooseConference={scope.kind === "all"}
        userConferenceId={scope.kind === "conference" ? scope.conferenceId : null}
        isSuperadmin={session.user.role === "superadmin"}
      />
      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} baseParams={{ conferenceId: sp.conferenceId }} />
      )}
    </div>
  );
}
