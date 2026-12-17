import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import PageHero from "@/components/public/PageHero";
import Reveal from "@/components/anim/Reveal";
import SpotlightCard from "@/components/anim/SpotlightCard";
import CountUp from "@/components/anim/CountUp";
import GenericBar from "@/components/charts/GenericBar";
import { Baby, Star, Users, HeartHandshake } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "About" };

async function getStats() {
  const [totalMembers, totalChurches, totalConfs, totalAreas, componentBreakdown] = await Promise.all([
    db.member.count({ where: { deletedAt: null } }),
    db.church.count({ where: { status: "active" } }),
    db.conference.count(),
    db.area.count(),
    db.member.groupBy({
      by: ["component"],
      where: { deletedAt: null },
      _count: { component: true },
    }),
  ]);
  const comp = (code: string) =>
    componentBreakdown.find((r) => r.component === code)?._count.component ?? 0;
  const componentData = [
    { name: "Mother Sunbeam", value: comp("MB") },
    { name: "Allen Stars", value: comp("AS") },
    { name: "Youth", value: comp("Y") },
    { name: "Young Adults", value: comp("YA") },
  ];
  return { totalMembers, totalChurches, totalConfs, totalAreas, componentData };
}

const components = [
  {
    code: "MB",
    name: "Mother Sunbeam",
    icon: Baby,
    color: "bg-sky-100 text-sky-700",
    body: "The foundation of the YPCD — children learn about Jesus through songs, stories and joyful service.",
  },
  {
    code: "AS",
    name: "Allen Stars",
    icon: Star,
    color: "bg-emerald-100 text-emerald-700",
    body: "Primary-age children grow in faith, fellowship and Christian service alongside their local church.",
  },
  {
    code: "Y",
    name: "Youth",
    icon: Users,
    color: "bg-amber-100 text-amber-700",
    body: "Teenagers and young people deepen their walk with Christ through discipleship, outreach and conference events.",
  },
  {
    code: "YA",
    name: "Young Adults",
    icon: HeartHandshake,
    color: "bg-violet-100 text-violet-700",
    body: "Young adults lead, mentor and serve — carrying the mission of the YPCD into the next generation.",
  },
];

export default async function AboutPage() {
  const stats = await getStats();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Who We Are"
          title="The Young People's & Children's Division"
          subtitle="The YPCD of the 19th Episcopal District exists to share the love of Christ with every child and young person in our churches — from the smallest Mother Sunbeam to the young adults who will lead tomorrow."
        />

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <Reveal className="text-center mb-14">
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-brand-600 mb-3">Our Structure</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">Four Components, One Mission</h2>
            <p className="text-slate-500 mt-4 max-w-2xl mx-auto">
              Organised into {stats.totalConfs} conferences, {stats.totalAreas} areas and{" "}
              {stats.totalChurches} active local churches, serving{" "}
              <span className="font-semibold text-brand-700">{stats.totalMembers.toLocaleString()} members</span>.
            </p>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {components.map((c, i) => {
              const Icon = c.icon;
              return (
                <Reveal key={c.code} delay={i * 0.08} className="h-full">
                  <SpotlightCard className="h-full">
                    <div className="card h-full p-6">
                      <div className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl ${c.color} mb-4`}>
                        <Icon size={22} />
                      </div>
                      <div className="text-xs font-bold tracking-widest text-slate-400 mb-1">{c.code}</div>
                      <h3 className="font-bold text-slate-900 mb-2">{c.name}</h3>
                      <p className="text-sm text-slate-500 leading-relaxed">{c.body}</p>
                    </div>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <Reveal>
            <div className="card p-6 sm:p-8 max-w-2xl mx-auto">
              <h3 className="font-bold text-slate-900 mb-1 text-center">Membership by Component</h3>
              <p className="text-sm text-slate-500 text-center mb-4">
                {stats.totalMembers.toLocaleString()} members across the district
              </p>
              <GenericBar data={stats.componentData} height={200} />
            </div>
          </Reveal>
        </section>

        <section className="bg-white border-y border-slate-200/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { value: stats.totalMembers, label: "Members" },
                { value: stats.totalChurches, label: "Active Churches" },
                { value: stats.totalConfs, label: "Conferences" },
                { value: stats.totalAreas, label: "Areas" },
              ].map((s, i) => (
                <Reveal key={s.label} delay={i * 0.06}>
                  <div className="stat-card border-brand-500 text-center">
                    <div className="text-4xl font-extrabold text-slate-900">
                      <CountUp value={s.value} />
                    </div>
                    <div className="text-xs font-medium text-slate-500 mt-1 uppercase tracking-wide">{s.label}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
