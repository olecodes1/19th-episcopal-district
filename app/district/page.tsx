import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import PageHero from "@/components/public/PageHero";
import Reveal from "@/components/anim/Reveal";
import CountUp from "@/components/anim/CountUp";
import DistrictExplorer, {
  type DistrictArea,
  type DistrictChurch,
  type DistrictConference,
} from "@/components/public/DistrictExplorer";
import { Layers, MapPin, Church, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "District" };

export default async function DistrictPage() {
  const conferences = await db.conference.findMany({
    orderBy: { conferenceName: "asc" },
    include: {
      areas: { orderBy: [{ areaName: "asc" }, { areaId: "asc" }] },
      churches: {
        orderBy: { localChurchName: "asc" },
        include: {
          _count: { select: { members: { where: { deletedAt: null } } } },
        },
      },
    },
  });

  const data: DistrictConference[] = conferences.map((c) => {
    const toChurch = (ch: (typeof c.churches)[number]): DistrictChurch => {
      const members = ch._count.members;
      return {
        id: ch.churchId,
        name: ch.localChurchName,
        members,
        active: members >= 1 && ch.status !== "inactive",
      };
    };

    const areaIds = new Set(c.areas.map((a) => a.areaId));
    const areas: DistrictArea[] = c.areas.map((a) => ({
      id: a.areaId,
      name: a.areaName || `Area ${a.areaId}`,
      president: a.areaPresidentName,
      director: a.areaDirectorName,
      churches: c.churches
        .filter((ch) => ch.areaId === a.areaId)
        .map(toChurch),
    }));

    const otherChurches = c.churches.filter(
      (ch) => ch.areaId == null || !areaIds.has(ch.areaId)
    );
    if (otherChurches.length > 0) {
      areas.push({
        id: -c.conferenceId,
        name: "Other churches",
        president: null,
        director: null,
        churches: otherChurches.map(toChurch),
      });
    }

    const churchList = areas.flatMap((a) => a.churches);
    return {
      id: c.conferenceId,
      name: c.conferenceName,
      president: c.conferencePresident,
      director: c.conferenceDirector,
      areas,
      churchCount: churchList.length,
      activeChurchCount: churchList.filter((ch) => ch.active).length,
      memberCount: churchList.reduce((sum, ch) => sum + ch.members, 0),
    };
  });

  const totalAreas = data.reduce((sum, c) => sum + c.areas.filter((a) => a.id > 0).length, 0);
  const totalChurches = data.reduce((sum, c) => sum + c.churchCount, 0);
  const activeChurches = data.reduce((sum, c) => sum + c.activeChurchCount, 0);
  const totalMembers = data.reduce((sum, c) => sum + c.memberCount, 0);

  const cards = [
    { label: "Conferences", value: data.length, icon: Layers, color: "border-cyan-500" },
    { label: "Areas", value: totalAreas, icon: MapPin, color: "border-violet-500" },
    { label: "Churches", value: totalChurches, icon: Church, color: "border-blue-500" },
    { label: "Active Churches", value: activeChurches, icon: Church, color: "border-brand-500" },
    { label: "Members", value: totalMembers, icon: Users, color: "border-amber-500" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Our District"
          title="Conferences, Areas & Churches"
          subtitle="The 19th Episcopal District YPD is organised into Conferences, each with its own
          Areas and Local Churches. Explore the full family below."
        />

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
            {cards.map((s, i) => {
              const Icon = s.icon;
              return (
                <Reveal key={s.label} delay={i * 0.06}>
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

          <DistrictExplorer conferences={data} />
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
