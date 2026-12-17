import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { attendanceBreakdownSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, forbidden, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";
import { getConferenceScope } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const breakdowns = await db.eventAttendanceBreakdown.findMany({
    where: { eventId: parseInt(id) },
    include: {
      church: { select: { localChurchName: true, conferenceId: true, areaId: true } },
    },
    orderBy: { attendanceCount: "desc" },
  });
  return ok(breakdowns);
});

export const POST = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");

  const { id } = await (ctx as Ctx).params;
  const eventId = parseInt(id);
  const event = await db.event.findUnique({ where: { eventId } });
  if (!event) return badRequest("Event not found");
  if (scope.kind === "conference" && event.conferenceId !== scope.conferenceId) {
    return forbidden("You can only edit events in your own conference.");
  }

  const body = await req.json();
  const parsed = attendanceBreakdownSchema.safeParse({ ...body, eventId });
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const data = parsed.data;

  // conference_admin cannot attribute breakdowns outside their conference
  if (session.user.role !== "superadmin") {
    if (data.conferenceId != null && data.conferenceId !== session.user.conferenceId) {
      return forbidden("Breakdown conference must be your own conference.");
    }
    if (data.churchId != null) {
      const church = await db.church.findUnique({ where: { churchId: data.churchId } });
      if (!church || church.conferenceId !== session.user.conferenceId) {
        return badRequest("Selected church does not belong to your conference.");
      }
    }
    data.conferenceId = session.user.conferenceId;
  }

  const breakdown = await db.eventAttendanceBreakdown.create({
    data: {
      eventId,
      conferenceId: data.conferenceId ?? null,
      areaId: data.areaId ?? null,
      churchId: data.churchId ?? null,
      attendanceCount: data.attendanceCount,
      notes: data.notes ?? null,
    },
  });
  return created(breakdown);
});
