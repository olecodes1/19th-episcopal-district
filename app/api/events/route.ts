import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { eventSchema, paginationSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, paginate, withErrorHandler } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  const url = new URL(req.url);
  const sp = url.searchParams;
  const { page, perPage } = paginationSchema.parse({ page: sp.get("page") ?? 1, perPage: sp.get("perPage") ?? 20 });
  const conferenceId = sp.get("conferenceId") ? parseInt(sp.get("conferenceId")!) : null;
  const effectiveConferenceId = session.user.role === "conference_admin" ? session.user.conferenceId : conferenceId;
  const where = effectiveConferenceId ? { conferenceId: effectiveConferenceId } : {};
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
  const body = await req.json();
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const data = parsed.data;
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
