import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { eventSchema, paginationSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, forbidden, paginate, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";
import { getConferenceScope } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const url = new URL(req.url);
  const sp = url.searchParams;
  const { page, perPage } = paginationSchema.parse({ page: sp.get("page") ?? 1, perPage: sp.get("perPage") ?? 20 });
  const requestedConferenceId = sp.get("conferenceId") ? parseInt(sp.get("conferenceId")!) : null;
  const scope = getConferenceScope(session.user, requestedConferenceId);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");
  const where = scope.kind === "conference" ? { conferenceId: scope.conferenceId } : {};
  const total = await db.event.count({ where });
  const { skip, take, meta } = paginate(total, page, perPage);
  const events = await db.event.findMany({
    where, skip, take, orderBy: { eventDate: "desc" },
    include: { conference: { select: { conferenceName: true } }, _count: { select: { breakdowns: true } } },
  });
  return ok({ events, meta });
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const body = await req.json();
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const data = parsed.data;

  // conference_admin can only create events for their own conference
  if (session.user.role !== "superadmin") {
    if (session.user.conferenceId == null) {
      return forbidden("Your account is not assigned to a conference.");
    }
    if (data.conferenceId != null && data.conferenceId !== session.user.conferenceId) {
      return forbidden("You can only add events to your own conference.");
    }
    data.conferenceId = session.user.conferenceId;
  }

  const event = await db.event.create({
    data: {
      episcopalDistrictId: 19,
      conferenceId: data.conferenceId ?? null,
      eventName: data.eventName,
      eventDate: data.eventDate ? new Date(data.eventDate) : null,
      location: data.location ?? null,
      description: data.description ?? null,
      attendanceCount: data.attendanceCount,
    },
  });
  return created(event);
});
