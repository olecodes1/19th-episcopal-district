import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import PageHero from "@/components/public/PageHero";
import Reveal from "@/components/anim/Reveal";
import SpotlightCard from "@/components/anim/SpotlightCard";
import { Church, MapPin, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Churches" };

export default async function ChurchesPage() {
  const churches = await db.church.findMany({
    where: { status: "active" },
    orderBy: { localChurchName: "asc" },
    include: {
      conference: { select: { conferenceName: true } },
      area: { select: { areaName: true } },
      _count: { select: { members: { where: { deletedAt: null } } } },
    },
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Local Churches"
          title="Our Churches"
          subtitle={`${churches.length} local churches where the YPCD lives and grows — each with its own Mother Sunbeams, Allen Stars, Youth and Young Adults.`}
        />

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          {churches.length === 0 ? (
            <div className="card p-10 text-center text-slate-400">No churches recorded yet.</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {churches.map((c, i) => (
                <Reveal key={c.churchId} delay={Math.min(i * 0.04, 0.4)} className="h-full">
                  <SpotlightCard className="h-full">
                    <div className="card h-full p-6">
                      <div className="flex items-start gap-4">
                        <div className="shrink-0 w-11 h-11 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                          <Church size={20} />
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-bold text-slate-900 leading-snug">{c.localChurchName}</h2>
                          {c.conference && (
                            <span className="badge badge-green mt-1.5">{c.conference.conferenceName}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5 text-sm text-slate-500 mt-4 pt-4 border-t border-slate-100">
                        {c.area?.areaName && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin size={13} className="text-slate-400" /> {c.area.areaName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={13} className="text-slate-400" />
                          {c._count.members} YPD member{c._count.members === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
