import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import PageHero from "@/components/public/PageHero";
import Reveal from "@/components/anim/Reveal";
import SpotlightCard from "@/components/anim/SpotlightCard";
import { db } from "@/lib/db";
import { getSignedDownloadUrl, keyFromUrl } from "@/lib/storage";
import { BookOpen, CalendarDays, Download, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "YPD Booklets" };

function formatDate(d: Date | null): string {
  if (!d) return "Date TBC";
  return d.toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
}

function safeFileName(name: string): string {
  return `${name.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "ypd-booklet"}.pdf`;
}

interface PublicBooklet {
  eventId: number;
  eventName: string;
  eventDate: Date | null;
  conferenceName: string;
  viewUrl: string;
  downloadUrl: string;
}

export default async function BookletsPage() {
  const events = await db.event.findMany({
    where: { eventBookletPath: { not: null } },
    orderBy: [{ eventDate: "desc" }, { eventId: "desc" }],
    select: {
      eventId: true,
      eventName: true,
      eventDate: true,
      eventBookletPath: true,
      conference: { select: { conferenceName: true } },
    },
  });

  const items: PublicBooklet[] = (
    await Promise.all(
      events.map(async (e) => {
        if (!e.eventBookletPath) return null;
        let viewUrl: string;
        let downloadUrl: string;
        try {
          const key = keyFromUrl(e.eventBookletPath);
          viewUrl = await getSignedDownloadUrl(key, 3600);
          downloadUrl = await getSignedDownloadUrl(key, 3600, safeFileName(e.eventName));
        } catch {
          viewUrl = e.eventBookletPath;
          downloadUrl = e.eventBookletPath;
        }
        return {
          eventId: e.eventId,
          eventName: e.eventName,
          eventDate: e.eventDate,
          conferenceName: e.conference?.conferenceName ?? "District",
          viewUrl,
          downloadUrl,
        };
      })
    )
  ).filter((b): b is PublicBooklet => b !== null);

  const groups: { name: string; rows: PublicBooklet[] }[] = [];
  for (const b of items) {
    const g = groups.find((x) => x.name === b.conferenceName);
    if (g) g.rows.push(b);
    else groups.push({ name: b.conferenceName, rows: [b] });
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Resources"
          title="YPD Booklets"
          subtitle="View or download the PDF booklet from conferences, conventions, seminars and other district events."
        />

        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
          {groups.length === 0 ? (
            <div className="card p-10 text-center text-slate-400">
              No booklets have been published yet. Please check back soon.
            </div>
          ) : (
            groups.map((group, gi) => (
              <div key={group.name}>
                <Reveal className="mb-5">
                  <h2 className="text-xl font-extrabold text-slate-900">{group.name}</h2>
                  <p className="text-sm text-slate-500">
                    {group.rows.length} booklet{group.rows.length === 1 ? "" : "s"} available
                  </p>
                </Reveal>
                <div className="grid sm:grid-cols-2 gap-5">
                  {group.rows.map((b, i) => (
                    <Reveal key={b.eventId} delay={Math.min(i * 0.05, 0.3) + gi * 0.02} className="h-full">
                      <SpotlightCard className="h-full">
                        <div className="card h-full p-6 flex flex-col">
                          <div className="flex items-start gap-3 mb-2">
                            <div className="w-10 h-10 shrink-0 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                              <BookOpen size={20} />
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-slate-900 leading-snug">{b.eventName}</h3>
                              <p className="inline-flex items-center gap-1.5 text-sm text-slate-500 mt-0.5">
                                <CalendarDays size={13} /> {formatDate(b.eventDate)}
                              </p>
                            </div>
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <a
                              href={b.viewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-primary text-sm"
                            >
                              <ExternalLink size={15} /> View PDF
                            </a>
                            <a
                              href={b.downloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-secondary text-sm border-brand-300 text-brand-800 hover:bg-brand-50"
                            >
                              <Download size={15} /> Download PDF
                            </a>
                          </div>
                        </div>
                      </SpotlightCard>
                    </Reveal>
                  ))}
                </div>
              </div>
            ))
          )}
          <Reveal>
            <p className="text-xs text-slate-400 text-center">
              PDFs open in a new tab. To save a copy, use the Download button or the save option in your browser.
            </p>
          </Reveal>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
