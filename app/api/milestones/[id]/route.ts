import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { milestoneSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const milestoneId = parseInt(id);
  const body = await req.json();
  const parsed = milestoneSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const milestone = await db.milestone.update({ where: { milestoneId }, data: parsed.data });
  await auditLog(fromRequest(req, session.user, "UPDATE_MILESTONE", `milestone_id=${id}`));
  return ok(milestone);
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const milestoneId = parseInt(id);
  const existing = await db.milestone.findUnique({ where: { milestoneId } });
  if (!existing) return notFound("Milestone not found");
  await db.milestone.delete({ where: { milestoneId } });
  await auditLog(fromRequest(req, session.user, "DELETE_MILESTONE", `milestone_id=${id}`));
  return noContent();
});
