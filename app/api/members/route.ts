import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { memberSchema, paginationSchema } from "@/lib/validations";
import {
  ok, created, unauthorized, badRequest, serverError, forbidden,
  paginate, withErrorHandler, pendingForbidden,
} from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";
import { getConferenceScope } from "@/lib/auth/roles";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export const GET = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();

  const url = new URL(req.url);
  const sp = url.searchParams;

  const { page, perPage } = paginationSchema.parse({
    page: sp.get("page") ?? 1,
    perPage: sp.get("perPage") ?? 50,
  });

  const search = sp.get("search") ?? "";
  const gender = sp.get("gender") ?? "";
  const component = sp.get("component") ?? "";
  const requestedConferenceId = sp.get("conferenceId")
    ? parseInt(sp.get("conferenceId")!)
    : null;
  const joinedYpd = sp.get("joinedYpd") ?? "";
  const fullMemberOfChurch = sp.get("fullMemberOfChurch") ?? "";
  const occupationalStatus = sp.get("occupationalStatus") ?? "";

  const scope = getConferenceScope(session.user, requestedConferenceId);
  if (scope.kind === "none") {
    return forbidden("Your account is not assigned to a conference.");
  }

  const where: Prisma.MemberWhereInput = {
    deletedAt: null,
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { surnameName: { contains: search, mode: "insensitive" } },
        { contact: { contains: search } },
      ],
    }),
    ...(gender && { gender }),
    ...(component && { component }),
    ...(scope.kind === "conference" && { conferenceId: scope.conferenceId }),
    ...(joinedYpd && { joinedYpd }),
    ...(fullMemberOfChurch && { fullMemberOfChurch }),
    ...(occupationalStatus && { occupationalStatus }),
  };

  const total = await db.member.count({ where });
  const { skip, take, meta } = paginate(total, page, perPage);

  const members = await db.member.findMany({
    where, skip, take,
    orderBy: [{ surnameName: "asc" }, { name: "asc" }],
    select: {
      memberId: true, name: true, surnameName: true, gender: true,
      component: true, contact: true, currentStatus: true,
      joinedYpd: true, fullMemberOfChurch: true, occupationalStatus: true,
      eligibleToVoteConference: true,
      conference: { select: { conferenceId: true, conferenceName: true } },
      church: { select: { churchId: true, localChurchName: true } },
      area: { select: { areaId: true, areaName: true } },
    },
  });

  return ok({ members, meta });
});

export const POST = withErrorHandler(async (req: Request) => {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();

  const body = await req.json();
  const parsed = memberSchema.safeParse(body);
  if (!parsed.success) return badRequest("Validation failed", parsed.error.flatten().fieldErrors);

  const data = parsed.data;

  if (session.user.role === "conference_admin" && data.conferenceId !== session.user.conferenceId) {
    return badRequest("You can only add members to your own conference.");
  }

  if (data.dob && data.churchId) {
    const dup = await db.member.findFirst({
      where: {
        churchId: data.churchId,
        dob: new Date(data.dob),
        name: { equals: data.name, mode: "insensitive" },
        surnameName: { equals: data.surnameName, mode: "insensitive" },
        deletedAt: null,
      },
    });
    if (dup) return badRequest("A member with the same name, date of birth and church already exists.");
  }

  try {
    const member = await db.member.create({
      data: {
        districtId: 19,
        conferenceId: data.conferenceId,
        areaId: data.areaId ?? null,
        churchId: data.churchId ?? null,
        memberNo: data.memberNo ?? null,
        name: data.name,
        surnameName: data.surnameName,
        gender: data.gender ?? null,
        dob: data.dob ? new Date(data.dob) : null,
        currentStatus: data.currentStatus,
        occupationalStatus: data.occupationalStatus ?? null,
        component: data.component ?? null,
        joinedYpd: data.joinedYpd ?? null,
        fullMemberOfChurch: data.fullMemberOfChurch ?? null,
        eligibleToVoteConference: data.eligibleToVoteConference,
        eligibleToVoteEpiscopal: data.eligibleToVoteEpiscopal,
        robbed: data.robbed,
        yearRobbed: data.yearRobbed ?? null,
        contact: data.contact ?? null,
      },
    });
    await auditLog(fromRequest(req, session.user, "CREATE_MEMBER", `member_id=${member.memberId}`));
    return created(member);
  } catch (err) {
    console.error("[POST /api/members]", err);
    return serverError();
  }
});
