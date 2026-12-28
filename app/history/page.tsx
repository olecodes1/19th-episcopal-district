import Link from "next/link";
import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import PageHero from "@/components/public/PageHero";
import Reveal from "@/components/anim/Reveal";
import SpotlightCard from "@/components/anim/SpotlightCard";
import { BookOpen, ArrowRight, Flag } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "History" };

export default async function HistoryPage() {
  const [stories, milestones] = await Promise.all([
    db.storyPage.findMany({
      where: { status: "published", deletedAt: null },
      orderBy: [{ storyYear: "desc" }, { createdAt: "desc" }],
    }),
    db.milestone.findMany({ orderBy: { milestoneYear: "desc" } }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Legacy"
          title="Our History"
          subtitle="Stories and milestones of the 19th Episcopal District
          YPD - decades of faith, service and fellowship."
        />

        {/* Stories */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <Reveal className="mb-10">
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-brand-600 mb-2">Stories</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Voices from the District</h2>
          </Reveal>
          {stories.length === 0 ? (
            <div className="card p-10 text-center text-slate-400">No published stories yet.</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {stories.map((s, i) => (
                <Reveal key={s.storyId} delay={Math.min(i * 0.06, 0.4)} className="h-full">
                  <SpotlightCard className="h-full">
                    <Link
                      href={`/history/${s.slug}`}
                      className="card group flex flex-col h-full p-6
                      hover:border-brand-300 transition-colors"
                    >
                      <div className="w-11 h-11 rounded-xl
                      bg-brand-50 text-brand-700 flex items-center justify-center mb-4">
                        <BookOpen size={20} />
                      </div>
                      <h3 className="font-bold
                       text-slate-900 leading-snug mb-1 group-hover:text-brand-700 transition-colors">
                        {s.title}
                      </h3>
                      {s.storyYear && <p className="text-sm text-slate-400 mb-3">{s.storyYear}</p>}
                      <span className="mt-auto inline-flex items-center
                      gap-1.5 text-sm font-semibold text-brand-700">
                        Read story
                        <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </Link>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          )}
        </section>

        {/* Milestones */}
        <section className="bg-white border-y border-slate-200/70">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-20">
            <Reveal className="mb-12 text-center">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-brand-600 mb-2">Timeline</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Milestones</h2>
            </Reveal>
            {milestones.length === 0 ? (
              <div className="card p-10 text-center text-slate-400">No milestones recorded yet.</div>
            ) : (
              <ol className="relative border-l-2 border-brand-200 ml-4 space-y-10">
                {milestones.map((m, i) => (
                  <Reveal key={m.milestoneId} delay={Math.min(i * 0.06, 0.4)}>
                    <li className="ml-8 relative">
                      <span className="absolute -left-[41px] top-1 flex items-center
                      justify-center w-9 h-9 rounded-full bg-white border-2 border-brand-500 shadow-sm">
                        <Flag size={14} className="text-brand-700" />
                      </span>
                      <div className="text-sm font-bold
                      text-brand-700 tracking-wide">{m.milestoneYear}</div>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">{m.title}</h3>
                      {m.descriptions && (
                        <p className="text-sm
                        text-slate-500 mt-2 leading-relaxed whitespace-pre-wrap">{m.descriptions}</p>
                      )}
                    </li>
                  </Reveal>
                ))}
              </ol>
            )}
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
