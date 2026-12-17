import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { legacyLeaderSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const leaderId = parseInt(id);
  const body = await req.json();
  const parsed = legacyLeaderSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const leader = await db.legacyLeader.update({ where: { leaderId }, data: parsed.data });
  await auditLog(fromRequest(req, session.user, "UPDATE_LEADER", `leader_id=${id}`));
  return ok(leader);
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const leaderId = parseInt(id);
  const existing = await db.legacyLeader.findUnique({ where: { leaderId } });
  if (!existing) return notFound("Leader not found");
  await db.legacyLeader.delete({ where: { leaderId } });
  await auditLog(fromRequest(req, session.user, "DELETE_LEADER", `leader_id=${id}`));
  return noContent();
});
