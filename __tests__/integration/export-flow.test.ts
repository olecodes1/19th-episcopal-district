/**
 * Integration tests — Export API flow
 *
 * @jest-environment node
 */

jest.mock("@/lib/db", () => ({
  db: {
    member: { findMany: jest.fn() },
    auditLog: { create: jest.fn() },
  },
}));

jest.mock("@/lib/auth", () => ({
  getSession: jest.fn(),
}));

import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { GET as exportGet } from "@/app/api/export/route";

const mockDb = db as jest.Mocked<typeof db>;
const mockGetSession = getSession as jest.MockedFunction<typeof getSession>;

function makeNextRequest(url: string): NextRequest {
  return new NextRequest(url);
}

const superadminSession = {
  user: { id: "uuid-1", email: "s@test.com", name: "S", role: "superadmin" as const, conferenceId: null },
};
const confAdminSession = {
  user: { id: "uuid-2", email: "c@test.com", name: "C", role: "conference_admin" as const, conferenceId: 2 },
};

const mockMembers = [
  {
    memberId: 1,
    name: "Thabo",
    surnameName: "Dlamini",
    memberNo: "001",
    gender: "M",
    component: "Y",
    joinedYpd: "Yes",
    robbed: "No",
    yearRobbed: null,
    fullMemberOfChurch: "Yes",
    eligibleToVoteEpiscopal: "No",
    eligibleToVoteConference: "Yes",
    occupationalStatus: "Student",
    contact: "0821234567",
    dob: new Date("2003-05-15"),
    conference: { conferenceName: "Cape Conference" },
    area: { areaName: "North Area" },
    church: { localChurchName: "St. Paul AME" },
  },
];

describe("GET /api/export", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await exportGet(makeNextRequest("http://localhost/api/export?type=members"));
    expect(res.status).toBe(401);
  });

  it("returns 400 for unknown export type", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    const res = await exportGet(makeNextRequest("http://localhost/api/export?type=unknown"));
    expect(res.status).toBe(400);
  });

  it("returns CSV with correct content-type for members export", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue(mockMembers);
    (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});

    const res = await exportGet(makeNextRequest("http://localhost/api/export?type=members"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/csv");
    expect(res.headers.get("Content-Disposition")).toMatch(/attachment; filename="members-export-/);
  });

  it("CSV body contains expected header columns", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);
    (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});

    const res = await exportGet(makeNextRequest("http://localhost/api/export?type=members"));
    const csv = await res.text();
    const headerRow = csv.split("\n")[0];
    expect(headerRow).toContain("Conference_Name");
    expect(headerRow).toContain("Surname");
    expect(headerRow).toContain("Gender");
    expect(headerRow).toContain("Component");
  });

  it("CSV body contains member data rows", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue(mockMembers);
    (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});

    const res = await exportGet(makeNextRequest("http://localhost/api/export?type=members"));
    const csv = await res.text();
    const rows = csv.split("\n");
    expect(rows).toHaveLength(2); // header + 1 member
    expect(rows[1]).toContain("Dlamini");
    expect(rows[1]).toContain("Cape Conference");
  });

  it("conference_admin export is scoped to their conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);
    (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});

    await exportGet(makeNextRequest("http://localhost/api/export?type=members"));

    const findCall = (mockDb.member.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where.conferenceId).toBe(2);
  });

  it("CSV properly escapes values containing commas", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([
      {
        ...mockMembers[0],
        surnameName: "De la Rey, Jr",
        conference: { conferenceName: "Cape, Western Conference" },
        area: null,
        church: null,
      },
    ]);
    (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});

    const res = await exportGet(makeNextRequest("http://localhost/api/export?type=members"));
    const csv = await res.text();
    // Values with commas must be quoted
    expect(csv).toContain('"De la Rey, Jr"');
    expect(csv).toContain('"Cape, Western Conference"');
  });
});
