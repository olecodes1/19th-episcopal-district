import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";

export const dynamic = "force-dynamic";
export const metadata = { title: "About" };

async function getStats() {
  const [totalMembers, totalChurches, totalConfs, totalAreas] = await Promise.all([
    db.member.count({ where: { deletedAt: null } }),
    db.church.count({ where: { status: "active" } }),
    db.conference.count(),
    db.area.count(),
  ]);
  return { totalMembers, totalChurches, totalConfs, totalAreas };
}

const components = [
  {
    code: "MB",
    name: "Mother Sunbeam",
    body: "The foundation of the YPCD — children learn about Jesus through songs, stories and service.",
  },
  {
    code: "AS",
    name: "Allen Stars",
    body: "Primary-age children grow in faith, fellowship and Christian service alongside their local church.",
  },
  {
    code: "Y",
    name: "Youth",
    body: "Teenagers and young people deepen their walk with Christ through discipleship, outreach and conference events.",
  },
  {
    code: "YA",
    name: "Young Adults",
    body: "Young adults lead, mentor and serve — carrying the mission of the YPCD into the next generation.",
  },
];

export default async function AboutPage() {
  const stats = await getStats();

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <section className="bg-green-700 text-white py-16 px-4 text-center">
          <h1 className="text-3xl font-bold mb-3">About the YPCD</h1>
          <p className="text-green-100 max-w-2xl mx-auto">
            The Young People&apos;s and Children&apos;s Division of the 19th Episcopal District —
            nurturing children and young people in the Episcopal/Anglican tradition of Southern Africa.
          </p>
        </section>

        <section className="max-w-5xl mx-auto px-4 py-14">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Our Structure</h2>
          <p className="text-gray-600 text-center max-w-2xl mx-auto mb-10">
            The district is organised into {stats.totalConfs} conferences, {stats.totalAreas} areas
            and {stats.totalChurches} active local churches, serving {stats.totalMembers.toLocaleString()} members.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {components.map((c) => (
              <div key={c.code} className="card p-5 text-center">
                <div className="text-2xl font-bold text-green-700 mb-1">{c.code}</div>
                <h3 className="font-semibold text-gray-800 mb-2">{c.name}</h3>
                <p className="text-sm text-gray-500">{c.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-gray-50 py-14 px-4">
          <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-6 text-center">
            {[
              { value: stats.totalMembers.toLocaleString(), label: "Members" },
              { value: stats.totalChurches.toLocaleString(), label: "Active Churches" },
              { value: stats.totalConfs.toLocaleString(), label: "Conferences" },
            ].map((s) => (
              <div key={s.label} className="stat-card border-green-500">
                <div className="text-3xl font-bold text-gray-800">{s.value}</div>
                <div className="text-xs text-gray-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
