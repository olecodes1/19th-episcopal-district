/**
 * GET /api/export?type=members&conferenceId=1
 *
 * Streams a CSV download — replicates actions/export.php
 * Column order matches the original CSV: "19th Episcopal District Membership Stats 2026.csv"
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { unauthorized } from "@/lib/api-helpers";
import { auditLog, fromRequest } from "@/lib/audit";

export const dynamic = "force-dynamic";

function escapeCsv(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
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

  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") ?? "members";
  const conferenceId = sp.get("conferenceId") ? parseInt(sp.get("conferenceId")!) : null;

  const effectiveConferenceId =
    session.user.role === "conference_admin" ? session.user.conferenceId : conferenceId;

  if (type === "members") {
    const members = await db.member.findMany({
      where: {
        deletedAt: null,
        ...(effectiveConferenceId && { conferenceId: effectiveConferenceId }),
      },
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
      fromRequest(req, session.user, "EXPORT_MEMBERS", `conferenceId=${effectiveConferenceId}`)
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
