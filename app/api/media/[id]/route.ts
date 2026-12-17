import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { mediaSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, withErrorHandler, pendingForbidden, serverError } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const mediaId = parseInt(id);
  const existing = await db.mediaItem.findFirst({ where: { mediaId, deletedAt: null } });
  if (!existing) return notFound("Media item not found");

  const body = await req.json();
  const parsed = mediaSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const item = await db.mediaItem.update({ where: { mediaId }, data: parsed.data });
  await auditLog(fromRequest(req, session.user, "UPDATE_MEDIA", `media_id=${id}`));
  return ok(item);
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const mediaId = parseInt(id);
  const existing = await db.mediaItem.findFirst({ where: { mediaId, deletedAt: null } });
  if (!existing) return notFound("Media item not found");

  try {
    await db.$transaction([
      db.mediaItem.update({ where: { mediaId }, data: { deletedAt: new Date() } }),
      db.deletedItem.create({
        data: {
          entityTable: "media_items", entityId: mediaId,
          sourcePath: `/admin/media`,
          dataJson: JSON.stringify(existing),
        },
      }),
    ]);
    await auditLog(fromRequest(req, session.user, "DELETE_MEDIA", `media_id=${id}`));
    return noContent();
  } catch (err) {
    console.error("[DELETE /api/media/[id]]", err);
    return serverError();
  }
});
