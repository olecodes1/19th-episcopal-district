import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import Reveal from "@/components/anim/Reveal";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = await db.storyPage.findFirst({
    where: { slug, status: "published", deletedAt: null },
  });
  if (!story) notFound();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <div className="bg-gradient-to-br from-brand-800 via-brand-700 to-teal-700 text-white">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
            <Reveal>
              <Link
                href="/history"
                className="inline-flex items-center gap-1.5 text-sm text-brand-100 hover:text-white transition-colors mb-6"
              >
                <ArrowLeft size={14} /> Back to History
              </Link>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{story.title}</h1>
              {story.storyYear && (
                <p className="mt-3 inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-semibold text-brand-100">
                  {story.storyYear}
                </p>
              )}
            </Reveal>
          </div>
        </div>

        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
          <Reveal>
            <div className="card p-8 sm:p-10">
              <div className="text-slate-700 leading-[1.8] whitespace-pre-wrap text-[15px]">
                {story.content || "No content yet."}
              </div>
            </div>
          </Reveal>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
