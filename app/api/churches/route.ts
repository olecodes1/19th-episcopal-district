import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { churchSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, withErrorHandler, pendingForbidden, forbidden } from "@/lib/api-helpers";
import { getConferenceScope } from "@/lib/auth/roles";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const url = new URL(req.url);
  const sp = url.searchParams;
  const requestedConferenceId = sp.get("conferenceId") ? parseInt(sp.get("conferenceId")!) : null;
  const activity = sp.get("activity"); // "active" | "inactive" | null

  const scope = getConferenceScope(session.user, requestedConferenceId);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");

  // Build the base where clause
  const where: Prisma.ChurchWhereInput = {
    ...(scope.kind === "conference" && { conferenceId: scope.conferenceId }),
    // Push activity filter to the DB: active = has ≥1 non-deleted member,
    // inactive = has 0 non-deleted members. Avoids a full table scan in memory.
    ...(activity === "active" && {
      members: { some: { deletedAt: null } },
    }),
    ...(activity === "inactive" && {
      members: { none: { deletedAt: null } },
    }),
  };

  const churches = await db.church.findMany({
    where, orderBy: { localChurchName: "asc" },
    include: {
      conference: { select: { conferenceName: true } },
      area: { select: { areaName: true } },
      _count: { select: { members: { where: { deletedAt: null } } } },
    },
  });
  return ok(churches);
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const body = await req.json();
  const parsed = churchSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const data = { districtId: 19, ...parsed.data };
  if (session.user.role !== "superadmin") {
    if (session.user.conferenceId == null) {
      return forbidden("Your account is not assigned to a conference.");
    }
    data.conferenceId = session.user.conferenceId;
    if (data.areaId != null) {
      const area = await db.area.findUnique({ where: { areaId: data.areaId } });
      if (!area || area.conferenceId !== session.user.conferenceId) {
        return badRequest("Selected area does not belong to your conference.");
      }
    }
  }
  const church = await db.church.create({ data });
  return created(church);
});
