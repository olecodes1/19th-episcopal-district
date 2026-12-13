import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { areaSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, withErrorHandler } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  const url = new URL(req.url);
  const conferenceId = url.searchParams.get("conferenceId");
  const where = conferenceId ? { conferenceId: parseInt(conferenceId) } : {};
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
  const body = await req.json();
  const parsed = areaSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const area = await db.area.create({ data: { districtId: 19, ...parsed.data } });
  return created(area);
});
