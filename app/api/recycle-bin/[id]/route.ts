import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { ok, noContent, unauthorized, notFound, forbidden, badRequest, withErrorHandler, pendingForbidden, serverError } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const TABLE_PK: Record<string, string> = {
  members: "memberId",
  media_items: "mediaId",
  story_pages: "storyId",
};

async function loadItem(id: number) {
  const item = await db.deletedItem.findUnique({ where: { deletedId: id } });
  if (!item || item.restoredAt) return null;
  return item;
}

async function checkScope(session: { user: { role: string; conferenceId?: number | null } }, item: { entityTable: string; dataJson: string }) {
  if (session.user.role === "superadmin") return true;
  if (item.entityTable !== "members") return true;
  try {
    const data = JSON.parse(item.dataJson) as { conferenceId?: number | null };
    return data.conferenceId === session.user.conferenceId;
  } catch {
    return false;
  }
}

// POST — restore the deleted entity
export const POST = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const item = await loadItem(parseInt(id));
  if (!item) return notFound("Deleted item not found");
  if (!(await checkScope(session, item))) return forbidden("You can only restore items in your own conference.");

  const pk = TABLE_PK[item.entityTable];
  if (!pk) return badRequest("Unknown entity type.");

  try {
    // Restore: clear deletedAt on the underlying row.
    const delegate = (
      {
        members: db.member,
        media_items: db.mediaItem,
        story_pages: db.storyPage,
      } as Record<string, { update: (args: unknown) => Promise<unknown> }>
    )[item.entityTable];
    await delegate.update({
      where: { [pk]: item.entityId },
      data: { deletedAt: null },
    });
    await db.deletedItem.update({
      where: { deletedId: item.deletedId },
      data: { restoredAt: new Date() },
    });
    await auditLog(fromRequest(req, session.user, "RESTORE_ITEM", `${item.entityTable}#${item.entityId}`));
    return ok({ restored: true });
  } catch (err) {
    console.error("[POST /api/recycle-bin/[id]]", err);
    return serverError("Could not restore item.");
  }
});

// DELETE — permanently purge the deleted entity and its record
export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const item = await loadItem(parseInt(id));
  if (!item) return notFound("Deleted item not found");
  if (!(await checkScope(session, item))) return forbidden("You can only purge items in your own conference.");

  const pk = TABLE_PK[item.entityTable];
  if (!pk) return badRequest("Unknown entity type.");

  try {
    const delegate = (
      {
        members: db.member,
        media_items: db.mediaItem,
        story_pages: db.storyPage,
      } as Record<string, { delete: (args: unknown) => Promise<unknown> }>
    )[item.entityTable];
    // Hard-delete the underlying row if it still exists, then remove the bin record.
    try {
      await delegate.delete({ where: { [pk]: item.entityId } });
    } catch {
      /* row may already be gone */
    }
    await db.deletedItem.delete({ where: { deletedId: item.deletedId } });
    await auditLog(fromRequest(req, session.user, "PURGE_ITEM", `${item.entityTable}#${item.entityId}`));
    return noContent();
  } catch (err) {
    console.error("[DELETE /api/recycle-bin/[id]]", err);
    return serverError("Could not purge item.");
  }
});
