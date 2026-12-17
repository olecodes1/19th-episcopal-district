import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import RecycleBinManager, { type BinItem } from "@/components/recycle-bin/RecycleBinManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recycle Bin" };

const TABLE_LABELS: Record<string, string> = {
  members: "Member",
  media_items: "Media Item",
  story_pages: "Story",
};

export default async function RecycleBinPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const deleted = await db.deletedItem.findMany({
    where: { restoredAt: null },
    orderBy: { deletedAt: "desc" },
    take: 200,
  });

  const isSuper = session.user.role === "superadmin";
  const confId = session.user.conferenceId;
  const filtered = isSuper
    ? deleted
    : deleted.filter((it) => {
        if (it.entityTable !== "members") return true;
        try {
          const data = JSON.parse(it.dataJson) as { conferenceId?: number | null };
          return data.conferenceId === confId;
        } catch {
          return false;
        }
      });

  const items: BinItem[] = filtered.map((it) => {
    let title = `#${it.entityId}`;
    try {
      const data = JSON.parse(it.dataJson) as Record<string, unknown>;
      title =
        (data.name as string) ??
        (data.title as string) ??
        (data.localChurchName as string) ??
        (data.eventName as string) ??
        title;
      if (data.surnameName) title = `${title} ${data.surnameName}`;
    } catch {
      /* keep fallback */
    }
    return {
      deletedId: it.deletedId,
      entityTable: it.entityTable,
      entityLabel: TABLE_LABELS[it.entityTable] ?? it.entityTable,
      entityId: it.entityId,
      title,
      deletedAt: it.deletedAt.toISOString(),
      sourcePath: it.sourcePath,
    };
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Recycle Bin</h1>
        <p className="text-sm text-slate-500">Deleted members, media and stories can be restored or permanently removed.</p>
      </div>
      <RecycleBinManager items={items} />
    </div>
  );
}
