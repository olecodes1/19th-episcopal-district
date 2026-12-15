import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import PageHero from "@/components/public/PageHero";
import Reveal from "@/components/anim/Reveal";
import SpotlightCard from "@/components/anim/SpotlightCard";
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
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Gatherings"
          title="Events & Activities"
          subtitle="Camps, conferences, rallies and fellowships across the district — past and upcoming."
        />

        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
          {events.length === 0 ? (
            <div className="card p-10 text-center text-slate-400">No events recorded yet.</div>
          ) : (
            <div className="relative">
              {/* Timeline rail */}
              <div className="absolute left-[19px] top-2 bottom-2 w-px bg-gradient-to-b from-brand-300 via-brand-200 to-transparent" />
              <div className="space-y-5">
                {events.map((e, i) => (
                  <Reveal key={e.eventId} delay={Math.min(i * 0.05, 0.4)}>
                    <div className="relative flex gap-5">
                      <div className="relative z-10 shrink-0 w-10 h-10 rounded-full bg-white border-2 border-brand-500 flex items-center justify-center shadow-sm">
                        <CalendarDays size={16} className="text-brand-700" />
                      </div>
                      <SpotlightCard className="flex-1">
                        <div className="card p-5">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h2 className="text-lg font-bold text-slate-900">{e.eventName}</h2>
                            <span className="text-sm font-semibold text-brand-700">{formatDate(e.eventDate)}</span>
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500 mt-2">
                            {e.conference && (
                              <span className="badge badge-green">{e.conference.conferenceName}</span>
                            )}
                            {e.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin size={13} /> {e.location}
                              </span>
                            )}
                            {e.attendanceCount > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <Users size={13} /> {e.attendanceCount} attended
                              </span>
                            )}
                          </div>
                          {e.description && (
                            <p className="text-sm text-slate-500 mt-3 leading-relaxed">{e.description}</p>
                          )}
                        </div>
                      </SpotlightCard>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
