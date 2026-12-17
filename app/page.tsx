import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import Reveal from "@/components/anim/Reveal";
import CountUp from "@/components/anim/CountUp";
import SplitReveal from "@/components/anim/SplitReveal";
import SpotlightCard from "@/components/anim/SpotlightCard";
import GenericBar from "@/components/charts/GenericBar";
import GenericPie from "@/components/charts/GenericPie";
import { ArrowRight, Sparkles, CalendarDays, BookOpen, Church, Users, MapPin, Layers } from "lucide-react";

export const dynamic = "force-dynamic";

async function getStats() {
  const [
    totalMembers,
    totalConfs,
    totalEvents,
    totalAreas,
    componentBreakdown,
    genderBreakdown,
    conferenceBreakdown,
    conferences,
    topEvents,
  ] = await Promise.all([
    db.member.count({ where: { deletedAt: null } }),
    db.conference.count(),
    db.event.count(),
    db.area.count(),
    db.member.groupBy({
      by: ["component"],
      where: { deletedAt: null },
      _count: { component: true },
    }),
    db.member.groupBy({
      by: ["gender"],
      where: { deletedAt: null },
      _count: { gender: true },
    }),
    db.member.groupBy({
      by: ["conferenceId"],
      where: { deletedAt: null },
      _count: { conferenceId: true },
    }),
    db.conference.findMany({
      select: { conferenceId: true, conferenceName: true },
      orderBy: { conferenceName: "asc" },
    }),
    db.event.findMany({
      where: { attendanceCount: { gt: 0 } },
      orderBy: { attendanceCount: "desc" },
      take: 6,
      select: { eventName: true, attendanceCount: true },
    }),
  ]);

  const allChurches = await db.church.findMany({
    select: {
      churchId: true,
      _count: { select: { members: { where: { deletedAt: null } } } },
    },
  });
  const activeChurches = allChurches.filter((c) => c._count.members >= 1).length;
  const inactiveChurches = allChurches.filter((c) => c._count.members === 0).length;

  return {
    totalMembers,
    totalConfs,
    totalEvents,
    totalAreas,
    activeChurches,
    inactiveChurches,
    componentBreakdown,
    genderBreakdown,
    conferenceBreakdown,
    conferences,
    topEvents,
  };
}

const components = [
  { code: "MB", name: "Mother Sunbeam", desc: "Little ones learning to shine for Jesus.", color: "bg-sky-100 text-sky-700" },
  { code: "AS", name: "Allen Stars", desc: "Primary-age children growing in faith & fellowship.", color: "bg-emerald-100 text-emerald-700" },
  { code: "Y", name: "Youth", desc: "Teenagers deepening their walk with Christ.", color: "bg-amber-100 text-amber-700" },
  { code: "YA", name: "Young Adults", desc: "Leading, mentoring and serving the next generation.", color: "bg-violet-100 text-violet-700" },
];

export default async function LandingPage() {
  const stats = await getStats();

  const comp = (code: string) =>
    stats.componentBreakdown.find((r) => r.component === code)?._count.component ?? 0;
  const gender = (g: string) =>
    stats.genderBreakdown.find((r) => r.gender === g)?._count.gender ?? 0;
  const componentData = [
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
    stats.conferences.find((c) => c.conferenceId === id)?.conferenceName ?? `#${id}`;
  const conferenceData = stats.conferenceBreakdown.map((r) => ({
    name: r.conferenceId == null ? "Unassigned" : confName(r.conferenceId),
    value: r._count.conferenceId,
  }));
  const topEventsData = stats.topEvents.map((e) => ({
    name: e.eventName.length > 22 ? `${e.eventName.slice(0, 20)}…` : e.eventName,
    value: e.attendanceCount,
  }));
  const hasCharts = stats.totalMembers > 0 || topEventsData.length > 0;

  const statCards = [
    { label: "Members", value: stats.totalMembers, icon: Users, color: "border-brand-500" },
    { label: "Active Churches", value: stats.activeChurches, icon: Church, color: "border-blue-500" },
    { label: "Areas", value: stats.totalAreas, icon: MapPin, color: "border-violet-500" },
    { label: "Conferences", value: stats.totalConfs, icon: Layers, color: "border-cyan-500" },
    { label: "Events", value: stats.totalEvents, icon: CalendarDays, color: "border-amber-500" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />

      {/* ─── Hero ─── */}
      <section className="relative overflow-hidden">
        {/* Decorative blobs */}
        <div className="blob bg-brand-300/50 w-[480px] h-[480px] -top-40 -left-40" />
        <div className="blob bg-amber-200/60 w-[420px] h-[420px] top-20 -right-32 animate-float-slower" />
        <div className="blob bg-teal-200/50 w-[380px] h-[380px] -bottom-40 left-1/3" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-24 text-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 mb-8">
              <Sparkles size={13} className="text-gold-500" />
              Young People&apos;s &amp; Children&apos;s Division
            </div>
          </Reveal>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-900 leading-[1.05]">
            <SplitReveal
              text="Faith. Fellowship. Future."
              accent={["Faith.", "Fellowship.", "Future."]}
            />
          </h1>

          <Reveal delay={0.5}>
            <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
              The 19th Episcopal District YPCD — nurturing children and young people
              across conferences, areas and local churches.
            </p>
          </Reveal>

          <Reveal delay={0.7} className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a href="#stats" className="btn-primary text-base px-7 py-3">
              Explore the District <ArrowRight size={16} />
            </a>
            <Link href="/about" className="btn-secondary text-base px-7 py-3">
              About Us
            </Link>
          </Reveal>

          {/* Floating logo */}
          <Reveal delay={0.9} className="mt-16">
            <div className="relative inline-block">
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-brand-400/40 to-amber-300/40 blur-2xl scale-125" />
              <Image
                src="/19thDistrict.png"
                alt="19th Episcopal District"
                width={140}
                height={140}
                className="relative rounded-full border-4 border-white shadow-2xl shadow-brand-900/20 animate-float-slow"
                priority
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ─── Components ─── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {components.map((c, i) => (
            <Reveal key={c.code} delay={i * 0.08}>
              <SpotlightCard className="h-full">
                <div className="card h-full p-5 text-center">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl ${c.color} font-bold text-lg mb-3`}>
                    {c.code}
                  </div>
                  <h3 className="font-bold text-slate-900">{c.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{c.desc}</p>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ─── Stats ─── */}
      <section id="stats" className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
        <Reveal className="text-center mb-12">
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-brand-600 mb-3">District at a Glance</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">One District, One Family</h2>
        </Reveal>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {statCards.map((s, i) => {
            const Icon = s.icon;
            return (
              <Reveal key={s.label} delay={i * 0.07}>
                <div className={`stat-card ${s.color} text-center h-full`}>
                  <Icon size={20} className="mx-auto text-slate-400 mb-2" />
                  <div className="text-3xl font-extrabold text-slate-900">
                    <CountUp value={s.value} />
                  </div>
                  <div className="text-xs font-medium text-slate-500 mt-1">{s.label}</div>
                </div>
              </Reveal>
            );
          })}
        </div>
        {stats.inactiveChurches > 0 && (
          <Reveal delay={0.3}>
            <p className="text-center text-sm text-slate-400 mt-6">
              + {stats.inactiveChurches} church{stats.inactiveChurches === 1 ? "" : "es"} awaiting their first YPD member
            </p>
          </Reveal>
        )}

        {hasCharts && (
          <div className="mt-14">
            <Reveal className="text-center mb-8">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-brand-600 mb-3">Membership Dashboard</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Our Membership in Numbers</h3>
              <p className="text-slate-500 mt-2 text-sm">
                Live summaries of our members across components, conferences and the district.
              </p>
            </Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {stats.totalMembers > 0 && (
                <>
                  <Reveal>
                    <div className="card p-6">
                      <h3 className="font-bold text-slate-900 mb-1">Members by Component</h3>
                      <p className="text-xs text-slate-500 mb-4">Mother Sunbeam, Allen Stars, Youth and Young Adults</p>
                      <GenericBar data={componentData} height={220} />
                    </div>
                  </Reveal>
                  <Reveal delay={0.08}>
                    <div className="card p-6">
                      <h3 className="font-bold text-slate-900 mb-1">Members by Gender</h3>
                      <p className="text-xs text-slate-500 mb-4">
                        {gender("M").toLocaleString()} male · {gender("F").toLocaleString()} female
                      </p>
                      <GenericPie data={genderData} height={220} colors={["#0284c7", "#db2777"]} />
                    </div>
                  </Reveal>
                  {conferenceData.length > 0 && (
                    <Reveal delay={0.12}>
                      <div className="card p-6">
                        <h3 className="font-bold text-slate-900 mb-1">Members by Conference</h3>
                        <p className="text-xs text-slate-500 mb-4">Distribution across the conferences of the district</p>
                        <GenericBar data={conferenceData} height={220} />
                      </div>
                    </Reveal>
                  )}
                </>
              )}
              {topEventsData.length > 0 && (
                <Reveal delay={0.16}>
                  <div className="card p-6">
                    <h3 className="font-bold text-slate-900 mb-1">Top Events by Attendance</h3>
                    <p className="text-xs text-slate-500 mb-4">Events with the highest recorded attendance</p>
                    <GenericBar
                      data={topEventsData}
                      height={220}
                      colors={["#d97706", "#0284c7", "#15803d", "#7c3aed", "#0891b2", "#db2777"]}
                    />
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ─── Feature cards ─── */}
      <section className="bg-white border-y border-slate-200/70 py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <Reveal className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">Get Involved</h2>
            <p className="text-slate-500 mt-3 max-w-xl mx-auto">
              Everything the YPCD does — from Sunday school to district gatherings — happens here.
            </p>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: "Our District",
                body: "Conferences, areas and local churches working together under one mission.",
                href: "/district",
                cta: "Explore District",
                icon: Church,
              },
              {
                title: "Events & Activities",
                body: "Camps, conferences, rallies and fellowships across the district year.",
                href: "/events",
                cta: "View Events",
                icon: CalendarDays,
              },
              {
                title: "Our History",
                body: "Decades of faith, stories and milestones that built this district.",
                href: "/history",
                cta: "Read Our Story",
                icon: BookOpen,
              },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <Reveal key={card.title} delay={i * 0.1} className="h-full">
                  <SpotlightCard className="h-full">
                    <Link href={card.href} className="card group flex flex-col h-full p-7 hover:border-brand-300 transition-colors">
                      <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mb-5 group-hover:bg-brand-700 group-hover:text-white transition-colors">
                        <Icon size={22} />
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 mb-2">{card.title}</h3>
                      <p className="text-sm text-slate-500 leading-relaxed flex-1">{card.body}</p>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                        {card.cta}
                        <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </Link>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── CTA band ─── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-teal-700 px-8 py-16 sm:px-16 text-center text-white">
            <div className="blob bg-white/10 w-72 h-72 -top-20 -right-20" />
            <div className="blob bg-gold-400/20 w-64 h-64 -bottom-24 -left-16" />
            <div className="relative">
              <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Serving Christ, One Child at a Time</h2>
              <p className="text-brand-100 max-w-xl mx-auto mb-8">
                Officers and conference leaders can access the district portal to manage
                membership, events and reports.
              </p>
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center gap-2 rounded-xl bg-white text-brand-800 font-bold px-7 py-3 shadow-lg hover:bg-brand-50 transition-colors"
              >
                Officer Sign In <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <PublicFooter />
    </div>
  );
}
