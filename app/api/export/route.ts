/**
 * GET /api/export?type=members&conferenceId=1
 *
 * Streams a CSV download — replicates actions/export.php
 * Column order matches the original CSV: "19th Episcopal District Membership Stats 2026.csv"
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { unauthorized, forbidden, pendingForbidden } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";
import { getConferenceScope } from "@/lib/auth/roles";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

function escapeCsv(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function row(values: (string | number | null | undefined)[]): string {
  return values.map(escapeCsv).join(",");
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.user.role === "pending") return pendingForbidden();

  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") ?? "members";
  const requestedConferenceId = sp.get("conferenceId") ? parseInt(sp.get("conferenceId")!) : null;

  const scope = getConferenceScope(session.user, requestedConferenceId);
  if (scope.kind === "none") {
    return forbidden("Your account is not assigned to a conference.");
  }

  if (type === "members") {
    const search = sp.get("search") ?? "";
    const gender = sp.get("gender") ?? "";
    const component = sp.get("component") ?? "";
    const joinedYpd = sp.get("joinedYpd") ?? "";
    const fullMemberOfChurch = sp.get("fullMemberOfChurch") ?? "";
    const occupationalStatus = sp.get("occupationalStatus") ?? "";

    const where: Prisma.MemberWhereInput = {
      deletedAt: null,
      ...(scope.kind === "conference" && { conferenceId: scope.conferenceId }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { surnameName: { contains: search, mode: "insensitive" } },
          { contact: { contains: search } },
        ],
      }),
      ...(gender && { gender }),
      ...(component && { component }),
      ...(joinedYpd && { joinedYpd }),
      ...(fullMemberOfChurch && { fullMemberOfChurch }),
      ...(occupationalStatus && { occupationalStatus }),
    };

    const members = await db.member.findMany({
      where,
      orderBy: [{ surnameName: "asc" }, { name: "asc" }],
      include: {
        conference: { select: { conferenceName: true } },
        area: { select: { areaName: true } },
        church: { select: { localChurchName: true } },
      },
    });

    const header = row([
      "Conference_Name", "Member_No.", "Church name", "Area",
      "Name", "Surname", "Date_of_Birth", "Gender", "Component",
      "Joined_Member_of_the_YPD", "Robed", "Year_Robed",
      "Full_Member_of_the_Church", "Eligible_to_Vote_at_Episcopal",
      "Elligible_to_vote_at_Conference", "Occupational_Status", "Contact",
    ]);

    const lines = members.map((m) =>
      row([
        m.conference?.conferenceName,
        m.memberNo,
        m.church?.localChurchName,
        m.area?.areaName,
        m.name,
        m.surnameName,
        m.dob ? m.dob.toISOString().split("T")[0] : "",
        m.gender,
        m.component,
        m.joinedYpd,
        m.robbed,
        m.yearRobbed,
        m.fullMemberOfChurch,
        m.eligibleToVoteEpiscopal,
        m.eligibleToVoteConference,
        m.occupationalStatus,
        m.contact,
      ])
    );

    const csv = [header, ...lines].join("\n");

    await auditLog(
      fromRequest(req, session.user, "EXPORT_MEMBERS",
        `conferenceId=${scope.kind === "conference" ? scope.conferenceId : "all"}`)
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="members-export-${Date.now()}.csv"`,
      },
    });
  }

  return NextResponse.json({ ok: false, message: "Unknown export type" }, { status: 400 });
}
