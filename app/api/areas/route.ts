import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { areaSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, withErrorHandler, pendingForbidden, forbidden } from "@/lib/api-helpers";
import { getConferenceScope } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const url = new URL(req.url);
  const requestedConferenceId = url.searchParams.get("conferenceId")
    ? parseInt(url.searchParams.get("conferenceId")!)
    : null;
  const scope = getConferenceScope(session.user, requestedConferenceId);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");
  const where = scope.kind === "conference" ? { conferenceId: scope.conferenceId } : {};
  const areas = await db.area.findMany({
    where, orderBy: { areaName: "asc" },
    include: {
      conference: { select: { conferenceName: true } },
      _count: { select: { members: { where: { deletedAt: null } } } },
    },
  });
  return ok(areas);
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const body = await req.json();
  const parsed = areaSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const data = { districtId: 19, ...parsed.data };
  if (session.user.role !== "superadmin") {
    if (session.user.conferenceId == null) {
      return forbidden("Your account is not assigned to a conference.");
    }
    data.conferenceId = session.user.conferenceId;
  }
  const area = await db.area.create({ data });
  return created(area);
});
