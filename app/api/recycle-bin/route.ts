import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { ok, unauthorized, forbidden, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

const TABLE_LABELS: Record<string, string> = {
  members: "Member",
  media_items: "Media Item",
  story_pages: "Story",
};

export const GET = withErrorHandler(async () => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();

  const items = await db.deletedItem.findMany({
    where: { restoredAt: null },
    orderBy: { deletedAt: "desc" },
    take: 200,
  });

  // Conference admins only see deleted items for their own conference's members.
  const isSuper = session.user.role === "superadmin";
  const confId = session.user.conferenceId;
  const filtered = isSuper
    ? items
    : items.filter((it) => {
        if (it.entityTable !== "members") return true;
        try {
          const data = JSON.parse(it.dataJson) as { conferenceId?: number | null };
          return data.conferenceId === confId;
        } catch {
          return false;
        }
      });

  const result = filtered.map((it) => {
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
      deletedAt: it.deletedAt,
      sourcePath: it.sourcePath,
    };
  });

  return ok(result);
});
