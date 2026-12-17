import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import MediaManager from "@/components/media/MediaManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Media & History" };

export default async function MediaPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const items = await db.mediaItem.findMany({
    where: { deletedAt: null },
    orderBy: { uploadedAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Media & History</h1>
        <p className="text-sm text-slate-500">Photos, videos and audio from YPCD events and ministries.</p>
      </div>
      <MediaManager items={items.map((m) => ({ ...m, uploadedAt: m.uploadedAt.toISOString() }))} />
    </div>
  );
}
