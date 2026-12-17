/**
 * /admin/history/booklet — YPD event booklets.
 * Upload, replace, download and remove the PDF booklet for each event.
 */

import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import { getSignedDownloadUrl, keyFromUrl } from "@/lib/storage";
import BookletManager, { type BookletEvent } from "@/components/history/BookletManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "YPD Booklet" };

export default async function BookletPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-800">YPD Booklet</h1>
        <div className="card p-8 text-center text-slate-400">
          Your account is not assigned to a conference.
        </div>
      </div>
    );
  }

  const events = await db.event.findMany({
    where: scope.kind === "conference" ? { conferenceId: scope.conferenceId } : {},
    orderBy: [{ eventDate: "desc" }, { eventId: "desc" }],
    select: {
      eventId: true,
      eventName: true,
      eventDate: true,
      eventBookletPath: true,
      conference: { select: { conferenceName: true } },
    },
  });

  const rows: BookletEvent[] = await Promise.all(
    events.map(async (e) => {
      let bookletUrl: string | null = null;
      if (e.eventBookletPath) {
        try {
          bookletUrl = await getSignedDownloadUrl(keyFromUrl(e.eventBookletPath));
        } catch {
          bookletUrl = e.eventBookletPath;
        }
      }
      return {
        eventId: e.eventId,
        eventName: e.eventName,
        eventDate: e.eventDate ? e.eventDate.toISOString() : null,
        conferenceName: e.conference?.conferenceName ?? null,
        bookletUrl,
      };
    })
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">YPD Booklet</h1>
        <p className="text-sm text-slate-500">
          Upload the PDF booklet for each event. Files must be PDF and 15 MB or smaller.
        </p>
      </div>
      <BookletManager events={rows} />
    </div>
  );
}
