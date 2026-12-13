import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { churchSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, withErrorHandler } from "@/lib/api-helpers";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  const url = new URL(req.url);
  const sp = url.searchParams;
  const conferenceId = sp.get("conferenceId") ? parseInt(sp.get("conferenceId")!) : null;
  const activity = sp.get("activity");
  const where: Prisma.ChurchWhereInput = { ...(conferenceId && { conferenceId }) };
  const churches = await db.church.findMany({
    where, orderBy: { localChurchName: "asc" },
    include: {
      conference: { select: { conferenceName: true } },
      area: { select: { areaName: true } },
      _count: { select: { members: { where: { deletedAt: null } } } },
    },
  });
  const filtered = activity
    ? churches.filter((c) => activity === "active" ? c._count.members >= 1 : c._count.members === 0)
    : churches;
  return ok(filtered);
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  const body = await req.json();
  const parsed = churchSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const church = await db.church.create({ data: { districtId: 19, ...parsed.data } });
  return created(church);
});
