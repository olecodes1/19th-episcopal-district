import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { milestoneSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async () => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const milestones = await db.milestone.findMany({ orderBy: { milestoneYear: "asc" } });
  return ok(milestones);
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const body = await req.json();
  const parsed = milestoneSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const milestone = await db.milestone.create({ data: parsed.data });
  return created(milestone);
});
