import Link from "next/link";
import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import { BookOpen } from "lucide-react";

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
    <div className="min-h-screen bg-white flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-12">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Our History</h1>
        <p className="text-gray-500 mb-10">Stories and milestones of the 19th Episcopal District YPCD.</p>

        {/* Stories */}
        <section className="mb-14">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Stories</h2>
          {stories.length === 0 ? (
            <div className="card p-8 text-center text-gray-400">No published stories yet.</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {stories.map((s) => (
                <Link key={s.storyId} href={`/history/${s.slug}`} className="card p-5 hover:shadow-md transition-shadow">
                  <BookOpen size={20} className="text-green-700 mb-3" />
                  <h3 className="font-semibold text-gray-800">{s.title}</h3>
                  {s.storyYear && <p className="text-sm text-gray-500 mt-1">{s.storyYear}</p>}
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Milestones */}
        <section>
          <h2 className="text-xl font-bold text-gray-800 mb-4">Milestones</h2>
          {milestones.length === 0 ? (
            <div className="card p-8 text-center text-gray-400">No milestones recorded yet.</div>
          ) : (
            <ol className="relative border-l border-green-200 ml-3 space-y-8">
              {milestones.map((m) => (
                <li key={m.milestoneId} className="ml-6">
                  <span className="absolute -left-2 mt-1.5 h-4 w-4 rounded-full bg-green-600 border-2 border-white" />
                  <div className="text-sm font-semibold text-green-700">{m.milestoneYear}</div>
                  <h3 className="font-semibold text-gray-800">{m.title}</h3>
                  {m.descriptions && (
                    <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{m.descriptions}</p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
