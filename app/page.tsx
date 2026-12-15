import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

async function getStats() {
  const [totalMembers, totalConfs, totalEvents, totalAreas] = await Promise.all([
    db.member.count({ where: { deletedAt: null } }),
    db.conference.count(),
    db.event.count(),
    db.area.count(),
  ]);

  const allChurches = await db.church.findMany({
    select: {
      churchId: true,
      _count: { select: { members: { where: { deletedAt: null } } } },
    },
  });
  const activeChurches = allChurches.filter((c) => c._count.members >= 1).length;
  const inactiveChurches = allChurches.filter((c) => c._count.members === 0).length;

  return { totalMembers, totalConfs, totalEvents, totalAreas, activeChurches, inactiveChurches };
}

export default async function LandingPage() {
  const stats = await getStats();

  return (
    <main className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="bg-green-700 text-white px-6 py-3 flex items-center justify-between shadow">
        <div className="flex items-center gap-3">
          <Image src="/19thDistrict.png" alt="Logo" width={36} height={36} className="rounded-full" />
          <span className="font-semibold text-lg">19th Episcopal District</span>
        </div>
        <Link
          href="/login"
          className="bg-white text-green-700 text-sm font-medium px-4 py-1.5 rounded-md hover:bg-green-50 transition-colors"
        >
          Admin Login
        </Link>
      </nav>

      {/* Hero */}
      <section className="text-center py-20 px-4 bg-gradient-to-b from-green-700 to-green-600 text-white">
        <Image
          src="/19thDistrict.png"
          alt="19th Episcopal District"
          width={120}
          height={120}
          className="mx-auto rounded-full mb-6 border-4 border-white shadow-lg"
        />
        <h1 className="text-4xl font-bold mb-2">19th Episcopal District</h1>
        <p className="text-xl text-green-100 mb-8">
          Young People&apos;s and Children&apos;s Division
        </p>
        <div className="flex gap-4 justify-center">
          <a
            href="#stats"
            className="bg-white text-green-700 font-semibold px-6 py-3 rounded-lg hover:bg-green-50 transition-colors"
          >
            Learn More
          </a>
          <Link
            href="/admin"
            className="border-2 border-white text-white font-semibold px-6 py-3 rounded-lg hover:bg-green-700/50 transition-colors"
          >
            View Dashboard
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section id="stats" className="max-w-5xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-10">
          District at a Glance
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: "Members", value: stats.totalMembers, color: "border-green-500" },
            { label: "Active Churches", value: stats.activeChurches, color: "border-blue-500" },
            { label: "Inactive Churches", value: stats.inactiveChurches, color: "border-yellow-500" },
            { label: "Areas", value: stats.totalAreas, color: "border-purple-500" },
            { label: "Conferences", value: stats.totalConfs, color: "border-cyan-500" },
            { label: "Events", value: stats.totalEvents, color: "border-red-500" },
          ].map((s) => (
            <div key={s.label} className={`stat-card ${s.color}`}>
              <div className="text-3xl font-bold text-gray-800">{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature cards */}
      <section className="bg-gray-50 py-16 px-4">
        <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-6">
          {[
            {
              title: "Our District",
              body: "Explore membership across conferences, areas and local churches.",
              href: "/admin",
              cta: "Explore",
            },
            {
              title: "Events & Activities",
              body: "Discover district events and their attendance records.",
              href: "/admin/events",
              cta: "View Events",
            },
            {
              title: "Our History",
              body: "Rich legacy through stories, media and historical milestones.",
              href: "/admin/history/stories",
              cta: "Our Story",
            },
          ].map((card) => (
            <div key={card.title} className="card p-6 text-center">
              <h3 className="font-bold text-lg text-gray-800 mb-2">{card.title}</h3>
              <p className="text-gray-500 text-sm mb-4">{card.body}</p>
              <Link
                href={card.href}
                className="text-green-600 text-sm font-medium border border-green-600 px-4 py-1.5 rounded-md hover:bg-green-50 transition-colors"
              >
                {card.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-green-800 text-green-200 text-center py-6 text-sm">
        © {new Date().getFullYear()} 19th Episcopal District — YPCD
      </footer>
    </main>
  );
}
