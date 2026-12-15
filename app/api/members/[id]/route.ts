import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { memberSchema } from "@/lib/validations";
import {
  ok, noContent, unauthorized, forbidden, badRequest, notFound, serverError,
  withErrorHandler, pendingForbidden,
} from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";
import { getConferenceScope } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandler(async (_req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");

  const { id: idStr } = await (ctx as Ctx).params;
  const id = parseInt(idStr);
  const member = await db.member.findFirst({
    where: { memberId: id, deletedAt: null },
    include: { conference: true, area: true, church: true },
  });
  if (!member) return notFound("Member not found");
  if (scope.kind === "conference" && member.conferenceId !== scope.conferenceId) {
    return forbidden("You can only view members in your own conference.");
  }
  return ok(member);
});

export const PUT = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");

  const { id: idStr } = await (ctx as Ctx).params;
  const id = parseInt(idStr);

  const existing = await db.member.findFirst({ where: { memberId: id, deletedAt: null } });
  if (!existing) return notFound("Member not found");

  if (scope.kind === "conference" && existing.conferenceId !== scope.conferenceId) {
    return forbidden("You can only edit members in your own conference.");
  }

  const body = await req.json();
  const parsed = memberSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  const data = parsed.data;
  if (session.user.role === "conference_admin" && data.conferenceId !== session.user.conferenceId) {
    return forbidden("You can only keep members in your own conference.");
  }

  try {
    const updated = await db.member.update({
      where: { memberId: id },
      data: {
        conferenceId: data.conferenceId, areaId: data.areaId ?? null,
        churchId: data.churchId ?? null, memberNo: data.memberNo ?? null,
        name: data.name, surnameName: data.surnameName,
        gender: data.gender ?? null, dob: data.dob ? new Date(data.dob) : null,
        currentStatus: data.currentStatus, occupationalStatus: data.occupationalStatus ?? null,
        component: data.component ?? null, joinedYpd: data.joinedYpd ?? null,
        fullMemberOfChurch: data.fullMemberOfChurch ?? null,
        eligibleToVoteConference: data.eligibleToVoteConference,
        eligibleToVoteEpiscopal: data.eligibleToVoteEpiscopal,
        robbed: data.robbed, yearRobbed: data.yearRobbed ?? null,
        contact: data.contact ?? null,
      },
    });
    await auditLog(fromRequest(req, session.user, "UPDATE_MEMBER", `member_id=${id}`));
    return ok(updated);
  } catch (err) {
    console.error("[PUT /api/members/[id]]", err);
    return serverError();
  }
});

export const DELETE = withErrorHandler(async (req: Request, ctx: unknown) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();
  const scope = getConferenceScope(session.user);
  if (scope.kind === "none") return forbidden("Your account is not assigned to a conference.");

  const { id: idStr } = await (ctx as Ctx).params;
  const id = parseInt(idStr);

  const existing = await db.member.findFirst({ where: { memberId: id, deletedAt: null } });
  if (!existing) return notFound("Member not found");

  if (scope.kind === "conference" && existing.conferenceId !== scope.conferenceId) {
    return forbidden("You can only delete members in your own conference.");
  }

  try {
    await db.$transaction([
      db.member.update({ where: { memberId: id }, data: { deletedAt: new Date() } }),
      db.deletedItem.create({
        data: {
          entityTable: "members", entityId: id,
          sourcePath: `/admin/members/${id}`,
          dataJson: JSON.stringify(existing),
        },
      }),
    ]);
    await auditLog(fromRequest(req, session.user, "DELETE_MEMBER", `member_id=${id}`));
    return noContent();
  } catch (err) {
    console.error("[DELETE /api/members/[id]]", err);
    return serverError();
  }
});
