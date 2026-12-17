import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { mediaSchema } from "@/lib/validations";
import { ok, created, unauthorized, badRequest, forbidden, withErrorHandler, pendingForbidden } from "@/lib/api-helpers";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const url = new URL(req.url);
  const sp = url.searchParams;
  const mediaType = sp.get("mediaType");
  const category = sp.get("category");
  const search = sp.get("search");
  const year = sp.get("year");

  const where: Prisma.MediaItemWhereInput = {
    deletedAt: null,
    ...(mediaType && mediaType !== "all" ? { mediaType } : {}),
    ...(category && category !== "all" ? { category } : {}),
    ...(year ? { mediaYear: parseInt(year) } : {}),
    ...(search && {
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { tags: { contains: search, mode: "insensitive" } },
      ],
    }),
  };

  const items = await db.mediaItem.findMany({
    where,
    orderBy: { uploadedAt: "desc" },
    take: 200,
  });
  return ok(items);
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const body = await req.json();
  const parsed = mediaSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);
  const item = await db.mediaItem.create({ data: parsed.data });
  return created(item);
});
