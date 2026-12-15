import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import { CalendarDays, MapPin, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Events" };

function formatDate(d: Date | null): string {
  if (!d) return "Date TBC";
  return d.toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
}

export default async function EventsPage() {
  const events = await db.event.findMany({
    orderBy: [{ eventDate: "desc" }, { eventId: "desc" }],
    include: { conference: { select: { conferenceName: true } } },
  });

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-12">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Events &amp; Activities</h1>
        <p className="text-gray-500 mb-8">District events and gatherings across all conferences.</p>

        {events.length === 0 ? (
          <div className="card p-8 text-center text-gray-400">No events recorded yet.</div>
        ) : (
          <div className="space-y-4">
            {events.map((e) => (
              <div key={e.eventId} className="card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3 sm:w-40 shrink-0">
                  <CalendarDays size={20} className="text-green-700" />
                  <span className="font-medium text-gray-800">{formatDate(e.eventDate)}</span>
                </div>
                <div className="flex-1">
                  <h2 className="font-semibold text-gray-800">{e.eventName}</h2>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 mt-1">
                    {e.conference && <span>{e.conference.conferenceName}</span>}
                    {e.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} /> {e.location}
                      </span>
                    )}
                    {e.attendanceCount > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Users size={12} /> {e.attendanceCount} attended
                      </span>
                    )}
                  </div>
                  {e.description && <p className="text-sm text-gray-500 mt-2">{e.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
