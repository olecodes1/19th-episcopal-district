import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { legacyLeaderSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async () => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const leaders = await db.legacyLeader.findMany({ orderBy: [{ roleType: "asc" }, { startYear: "asc" }] });
  return ok(leaders);
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const body = await req.json();
  const parsed = legacyLeaderSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const leader = await db.legacyLeader.create({ data: parsed.data });
  return created(leader);
});
