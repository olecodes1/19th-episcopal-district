import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getConferenceScope } from "@/lib/auth/roles";
import { uploadFile, deleteFile, keyFromUrl } from "@/lib/storage";
import {
  ok,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  withErrorHandler,
  pendingForbidden,
} from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

type EventRef = { eventId: number; eventBookletPath: string | null };
type LoadResult = { error: Response; event?: undefined } | { error?: undefined; event: EventRef };

async function loadEventForWrite(ctx: unknown): Promise<LoadResult> {
  const session = await getSession();
  if (!session) return { error: unauthorized() };
  if (session.user.role === "pending") return { error: pendingForbidden() };
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") return { error: forbidden("Your account is not assigned to a conference.") };

  const { id: idStr } = await (ctx as Ctx).params;
  const eventId = parseInt(idStr);
  if (!Number.isFinite(eventId)) return { error: badRequest("Invalid event id") };

  const event = await db.event.findUnique({
    where: { eventId },
    select: { eventId: true, conferenceId: true, eventBookletPath: true },
  });
  if (!event) return { error: notFound("Event not found") };
  if (scope.kind === "conference" && event.conferenceId !== scope.conferenceId) {
    return { error: forbidden("You can only manage booklets for events in your own conference.") };
  }
  return { event };
}

export const POST = withErrorHandler(async (req: Request, ctx: unknown) => {
  const loaded = await loadEventForWrite(ctx);
  if (!loaded.event) return loaded.error!;
  const { event } = loaded;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") {
    return badRequest("Choose a PDF file to upload.");
  }
  if (file.type !== "application/pdf") {
    return badRequest("Only PDF files are allowed for the booklet.");
  }
  if (file.size <= 0) {
    return badRequest("The selected file is empty.");
  }
  if (file.size > MAX_BYTES) {
    return badRequest("The PDF must be 15 MB or smaller.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `booklets/event-${event.eventId}-${Date.now()}.pdf`;
  const url = await uploadFile(buffer, key, "application/pdf");

  // Remove the previous booklet file when it is replaced.
  if (event.eventBookletPath) {
    try {
      await deleteFile(keyFromUrl(event.eventBookletPath));
    } catch (err) {
      console.error("[POST /api/events/[id]/booklet] old file delete failed", err);
    }
  }

  const updated = await db.event.update({
    where: { eventId: event.eventId },
    data: { eventBookletPath: url },
    select: { eventId: true, eventBookletPath: true },
  });
  return ok(updated);
});

export const DELETE = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const loaded = await loadEventForWrite(ctx);
  if (!loaded.event) return loaded.error!;
  const { event } = loaded;

  if (event.eventBookletPath) {
    try {
      await deleteFile(keyFromUrl(event.eventBookletPath));
    } catch (err) {
      console.error("[DELETE /api/events/[id]/booklet] file delete failed", err);
    }
  }

  const updated = await db.event.update({
    where: { eventId: event.eventId },
    data: { eventBookletPath: null },
    select: { eventId: true, eventBookletPath: true },
  });
  return ok(updated);
});
