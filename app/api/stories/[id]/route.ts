import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { storyPageSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, withErrorHandler, pendingForbidden, serverError } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const story = await db.storyPage.findUnique({ where: { storyId: parseInt(id) } });
  if (!story || story.deletedAt) return notFound("Story not found");
  return ok(story);
});

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const storyId = parseInt(id);
  const existing = await db.storyPage.findFirst({ where: { storyId, deletedAt: null } });
  if (!existing) return notFound("Story not found");

  const body = await req.json();
  const parsed = storyPageSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  if (parsed.data.slug !== existing.slug) {
    const dup = await db.storyPage.findUnique({ where: { slug: parsed.data.slug } });
    if (dup) return badRequest("A story with this slug already exists.");
  }
  const story = await db.storyPage.update({ where: { storyId }, data: parsed.data });
  await auditLog(fromRequest(req, session.user, "UPDATE_STORY", `story_id=${id}`));
  return ok(story);
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const storyId = parseInt(id);
  const existing = await db.storyPage.findFirst({ where: { storyId, deletedAt: null } });
  if (!existing) return notFound("Story not found");

  try {
    await db.$transaction([
      db.storyPage.update({ where: { storyId }, data: { deletedAt: new Date() } }),
      db.deletedItem.create({
        data: {
          entityTable: "story_pages", entityId: storyId,
          sourcePath: `/admin/history/stories`,
          dataJson: JSON.stringify(existing),
        },
      }),
    ]);
    await auditLog(fromRequest(req, session.user, "DELETE_STORY", `story_id=${id}`));
    return noContent();
  } catch (err) {
    console.error("[DELETE /api/stories/[id]]", err);
    return serverError();
  }
});
