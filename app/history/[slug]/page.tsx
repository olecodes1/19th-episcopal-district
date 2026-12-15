import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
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
    <div className="min-h-screen bg-white flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <Link href="/history" className="inline-flex items-center gap-1.5 text-sm text-green-700 hover:underline mb-6">
          <ArrowLeft size={14} /> Back to History
        </Link>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">{story.title}</h1>
        {story.storyYear && <p className="text-gray-500 mb-8">{story.storyYear}</p>}
        <article className="prose-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
          {story.content || "No content yet."}
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
