import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { churchSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, forbidden, withErrorHandler, pendingForbidden, serverError } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function canMutate(session: { user: { role: string; conferenceId?: number | null } }, churchConferenceId: number | null) {
  if (session.user.role === "superadmin") return true;
  return session.user.role === "conference_admin" && session.user.conferenceId != null && churchConferenceId === session.user.conferenceId;
}

export const GET = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const church = await db.church.findUnique({
    where: { churchId: parseInt(id) },
    include: {
      conference: { select: { conferenceName: true } },
      area: { select: { areaName: true } },
      _count: { select: { members: true } },
    },
  });
  if (!church) return notFound("Church not found");
  return ok(church);
});

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const churchId = parseInt(id);

  const existing = await db.church.findUnique({ where: { churchId } });
  if (!existing) return notFound("Church not found");
  if (!(await canMutate(session, existing.conferenceId))) {
    return forbidden("You can only edit churches in your own conference.");
  }

  const body = await req.json();
  const parsed = churchSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  const data = { ...parsed.data };
  if (session.user.role === "conference_admin") {
    data.conferenceId = session.user.conferenceId;
    // area must belong to their conference (or be cleared)
    if (data.areaId != null) {
      const area = await db.area.findUnique({ where: { areaId: data.areaId } });
      if (!area || area.conferenceId !== session.user.conferenceId) {
        return badRequest("Selected area does not belong to your conference.");
      }
    }
  }
  const church = await db.church.update({ where: { churchId }, data });
  await auditLog(fromRequest(req, session.user, "UPDATE_CHURCH", `church_id=${id}`));
  return ok(church);
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const churchId = parseInt(id);

  const existing = await db.church.findUnique({
    where: { churchId },
    include: { _count: { select: { members: true } } },
  });
  if (!existing) return notFound("Church not found");
  if (!(await canMutate(session, existing.conferenceId))) {
    return forbidden("You can only delete churches in your own conference.");
  }
  if (existing._count.members > 0) {
    return badRequest("Cannot delete: church still has members assigned.");
  }
  try {
    await db.church.delete({ where: { churchId } });
  } catch {
    return serverError("Could not delete church.");
  }
  await auditLog(fromRequest(req, session.user, "DELETE_CHURCH", `church_id=${id}`));
  return noContent();
});
