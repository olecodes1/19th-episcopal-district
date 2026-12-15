import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { conferenceSchema } from "@/lib/validations";
import { ok, created, unauthorized, forbidden, badRequest, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async () => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const conferences = await db.conference.findMany({
    orderBy: { conferenceName: "asc" },
    include: { _count: { select: { members: { where: { deletedAt: null } } } } },
  });
  return ok(conferences);
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  if (session.user.role !== "superadmin") return forbidden();
  const body = await req.json();
  const parsed = conferenceSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const conference = await db.conference.create({ data: parsed.data });
  return created(conference);
});
