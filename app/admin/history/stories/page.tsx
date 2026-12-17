import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import StoriesManager from "@/components/history/StoriesManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story Pages" };

export default async function StoriesPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const stories = await db.storyPage.findMany({
    where: { deletedAt: null },
    orderBy: [{ storyYear: "desc" }, { createdAt: "desc" }],
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Story Pages</h1>
        <p className="text-sm text-slate-500">Published stories appear on the public History page.</p>
      </div>
      <StoriesManager stories={stories.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() }))} />
    </div>
  );
}
