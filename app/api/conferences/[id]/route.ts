import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { conferenceSchema } from "@/lib/validations";
import { ok, noContent, unauthorized, notFound, badRequest, forbidden, withErrorHandler, pendingForbidden, serverError } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const { id } = await (ctx as Ctx).params;
  const conference = await db.conference.findUnique({
    where: { conferenceId: parseInt(id) },
    include: { _count: { select: { members: true, churches: true, areas: true, events: true } } },
  });
  if (!conference) return notFound("Conference not found");
  return ok(conference);
});

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  if (session.user.role !== "superadmin") return forbidden("Only superadmins can edit conferences.");
  const { id } = await (ctx as Ctx).params;
  const body = await req.json();
  const parsed = conferenceSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const conference = await db.conference.update({
    where: { conferenceId: parseInt(id) },
    data: parsed.data,
  });
  await auditLog(fromRequest(req, session.user, "UPDATE_CONFERENCE", `conference_id=${id}`));
  return ok(conference);
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  if (session.user.role !== "superadmin") return forbidden("Only superadmins can delete conferences.");
  const { id } = await (ctx as Ctx).params;
  const conferenceId = parseInt(id);

  const counts = await db.conference.findUnique({
    where: { conferenceId },
    include: { _count: { select: { members: true, churches: true, areas: true, events: true, appUsers: true } } },
  });
  if (!counts) return notFound("Conference not found");
  const total =
    counts._count.members + counts._count.churches + counts._count.areas +
    counts._count.events + counts._count.appUsers;
  if (total > 0) {
    return badRequest(
      `Cannot delete: conference has ${counts._count.members} members, ${counts._count.churches} churches, ${counts._count.areas} areas, ${counts._count.events} events and ${counts._count.appUsers} admin users.`
    );
  }
  try {
    await db.conference.delete({ where: { conferenceId } });
  } catch {
    return serverError("Could not delete conference.");
  }
  await auditLog(fromRequest(req, session.user, "DELETE_CONFERENCE", `conference_id=${id}`));
  return noContent();
});
