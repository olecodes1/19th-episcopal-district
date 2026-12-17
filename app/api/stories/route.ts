import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { storyPageSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const where: Prisma.StoryPageWhereInput = {
    deletedAt: null,
    ...(status && status !== "all" ? { status } : {}),
  };
  const stories = await db.storyPage.findMany({
    where,
    orderBy: [{ storyYear: "desc" }, { createdAt: "desc" }],
  });
  return ok(stories);
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const body = await req.json();
  const parsed = storyPageSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  const existing = await db.storyPage.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) return badRequest("A story with this slug already exists.");

  const story = await db.storyPage.create({ data: parsed.data });
  return created(story);
});
