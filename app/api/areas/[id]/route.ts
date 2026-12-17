import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { areaSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, forbidden, withErrorHandler, pendingForbidden, serverError } from "@/lib/api-helpers";
import { getConferenceScope } from "@/lib/auth/roles";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function canMutate(session: { user: { role: string; conferenceId?: number | null } }, areaConferenceId: number | null) {
  if (session.user.role === "superadmin") return true;
  return session.user.role === "conference_admin" && session.user.conferenceId != null && areaConferenceId === session.user.conferenceId;
}

export const GET = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const area = await db.area.findUnique({
    where: { areaId: parseInt(id) },
    include: { conference: { select: { conferenceName: true } }, _count: { select: { members: true, churches: true } } },
  });
  if (!area) return notFound("Area not found");
  return ok(area);
});

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const areaId = parseInt(id);

  const existing = await db.area.findUnique({ where: { areaId } });
  if (!existing) return notFound("Area not found");
  if (!(await canMutate(session, existing.conferenceId))) {
    return forbidden("You can only edit areas in your own conference.");
  }

  const body = await req.json();
  const parsed = areaSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  // conference_admin cannot move an area to another conference
  const data = { ...parsed.data };
  if (session.user.role === "conference_admin") {
    data.conferenceId = session.user.conferenceId;
  }
  const area = await db.area.update({ where: { areaId }, data });
  await auditLog(fromRequest(req, session.user, "UPDATE_AREA", `area_id=${id}`));
  return ok(area);
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const areaId = parseInt(id);

  const existing = await db.area.findUnique({
    where: { areaId },
    include: { _count: { select: { members: true, churches: true } } },
  });
  if (!existing) return notFound("Area not found");
  if (!(await canMutate(session, existing.conferenceId))) {
    return forbidden("You can only delete areas in your own conference.");
  }
  if (existing._count.members + existing._count.churches > 0) {
    return badRequest("Cannot delete: area still has members or churches assigned.");
  }
  try {
    await db.area.delete({ where: { areaId } });
  } catch {
    return serverError("Could not delete area.");
  }
  await auditLog(fromRequest(req, session.user, "DELETE_AREA", `area_id=${id}`));
  return noContent();
});
