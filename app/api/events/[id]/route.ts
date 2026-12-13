import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { eventSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, serverError, withErrorHandler, forbidden } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  const { id: idStr } = await (ctx as Ctx).params;
  const event = await db.event.findUnique({
    where: { eventId: parseInt(idStr) },
    include: { conference: true, breakdowns: { include: { church: { select: { localChurchName: true } } }, orderBy: { attendanceCount: "desc" } } },
  });
  if (!event) return notFound("Event not found");
  return ok(event);
});

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  const { id: idStr } = await (ctx as Ctx).params;
  const body = await req.json();
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const data = parsed.data;
  try {
    const updated = await db.event.update({
      where: { eventId: parseInt(idStr) },
      data: {
        eventName: data.eventName, conferenceId: data.conferenceId ?? null,
        eventDate: data.eventDate ? new Date(data.eventDate) : null,
        location: data.location ?? null, description: data.description ?? null,
        attendanceCount: data.attendanceCount,
      },
    });
    return ok(updated);
  } catch { return serverError(); }
});

export const DELETE = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role !== "superadmin") return forbidden("Only superadmins can delete events");
  const { id: idStr } = await (ctx as Ctx).params;
  await db.event.delete({ where: { eventId: parseInt(idStr) } });
  return noContent();
});
