import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { ok, noContent, unauthorized, notFound, badRequest, forbidden, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";
import { getConferenceScope } from "@/lib/auth/roles";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");

  const { id } = await (ctx as Ctx).params;
  const breakdownId = parseInt(id);
  const breakdown = await db.eventAttendanceBreakdown.findUnique({
    where: { breakdownId },
    include: { event: { select: { conferenceId: true } } },
  });
  if (!breakdown) return notFound("Breakdown not found");
  if (scope.kind === "conference" && breakdown.event.conferenceId !== scope.conferenceId) {
    return forbidden("You can only edit events in your own conference.");
  }
  if (breakdown.conferenceId != null && scope.kind === "conference" && breakdown.conferenceId !== scope.conferenceId) {
    return forbidden("You can only delete breakdowns in your own conference.");
  }

  await db.eventAttendanceBreakdown.delete({ where: { breakdownId } });
  await auditLog(fromRequest(req, session.user, "DELETE_BREAKDOWN", `breakdown_id=${id}`));
  return noContent();
});
