import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { eventSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, withErrorHandler, forbidden, pendingForbidden } from "@/lib/api-helpers";
import { getConferenceScope } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");

  const { id: idStr } = await (ctx as Ctx).params;
  const event = await db.event.findUnique({
    where: { eventId: parseInt(idStr) },
    include: { conference: true, breakdowns: { include: { church: { select: { localChurchName: true } } }, orderBy: { attendanceCount: "desc" } } },
  });
  if (!event) return notFound("Event not found");
  if (scope.kind === "conference" && event.conferenceId !== scope.conferenceId) {
    return forbidden("You can only view events in your own conference.");
  }
  return ok(event);
});

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");

  const { id: idStr } = await (ctx as Ctx).params;
  const id = parseInt(idStr);

  const existing = await db.event.findUnique({ where: { eventId: id } });
  if (!existing) return notFound("Event not found");

  // conference_admin can only update events in their own conference
  if (scope.kind === "conference" && existing.conferenceId !== scope.conferenceId) {
    return forbidden("You can only edit events in your own conference.");
  }

  const body = await req.json();
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const data = parsed.data;

  // conference_admin cannot move an event to another conference
  if (session.user.role === "conference_admin") {
    if (data.conferenceId != null && data.conferenceId !== session.user.conferenceId) {
      return forbidden("You can only keep events in your own conference.");
    }
    data.conferenceId = session.user.conferenceId;
  }

  const updated = await db.event.update({
    where: { eventId: id },
    data: {
      eventName: data.eventName, conferenceId: data.conferenceId ?? null,
      eventDate: data.eventDate ? new Date(data.eventDate) : null,
      location: data.location ?? null, description: data.description ?? null,
      attendanceCount: data.attendanceCount,
    },
  });
  return ok(updated);
});

export const DELETE = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  if (session.user.role !== "superadmin") return forbidden("Only superadmins can delete events");
  const { id: idStr } = await (ctx as Ctx).params;
  await db.event.delete({ where: { eventId: parseInt(idStr) } });
  return noContent();
});
