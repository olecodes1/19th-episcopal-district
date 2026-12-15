/**
 * Integration tests — Authorization, scoping and role flows
 *
 * Covers the gaps found in review:
 * - pending (unprovisioned) users are blocked on every data route
 * - conference_admin with no conferenceId is blocked (no data leak)
 * - conference_admin cannot read/edit/move records across conferences
 * - events created/updated by conference_admin stay in their conference
 * - areas/churches/export are scoped for conference_admin
 *
 * @jest-environment node
 */

jest.mock("@/lib/db", () => ({
  db: {
    member: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    event: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    area: { findMany: jest.fn(), create: jest.fn() },
    church: { findMany: jest.fn(), create: jest.fn() },
    conference: { findMany: jest.fn(), create: jest.fn() },
    deletedItem: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn(),
  },
}));

jest.mock("@/lib/auth", () => ({
  getSession: jest.fn(),
}));

import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import { GET as getMembers, POST as postMember } from "@/app/api/members/route";
import { GET as getMember, PUT as putMember } from "@/app/api/members/[id]/route";
import { GET as getEvents, POST as postEvent } from "@/app/api/events/route";
import { GET as getEvent, PUT as putEvent } from "@/app/api/events/[id]/route";
import { GET as getAreas } from "@/app/api/areas/route";
import { GET as getChurches } from "@/app/api/churches/route";
import { GET as exportGet } from "@/app/api/export/route";

const mockDb = db as jest.Mocked<typeof db>;
const mockGetSession = getSession as jest.MockedFunction<typeof getSession>;

function makeRequest(url: string, method = "GET", body?: unknown): Request {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
}
function makeCtx(id: string) {
  return { params: Promise.resolve({ id }) };
}

const superadminSession = {
  user: { id: "uuid-super", email: "super@test.com", name: "Super", role: "superadmin" as const, conferenceId: null },
};
const confAdminSession = {
  user: { id: "uuid-conf", email: "conf@test.com", name: "Conf", role: "conference_admin" as const, conferenceId: 2 },
};
const unassignedConfSession = {
  user: { id: "uuid-unassigned", email: "u@test.com", name: "U", role: "conference_admin" as const, conferenceId: null },
};
const pendingSession = {
  user: { id: "uuid-pending", email: "p@test.com", name: "P", role: "pending" as const, conferenceId: null },
};

const validMemberBody = {
  name: "Thabo",
  surnameName: "Dlamini",
  conferenceId: 2,
  gender: "M",
  component: "Y",
  joinedYpd: "Yes",
  fullMemberOfChurch: "No",
  eligibleToVoteConference: "No",
  eligibleToVoteEpiscopal: "No",
  robbed: "No",
};

const validEventBody = { eventName: "Rally", attendanceCount: 10 };

beforeEach(() => {
  jest.clearAllMocks();
  (mockDb.member.count as jest.Mock).mockResolvedValue(0);
  (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);
  (mockDb.member.findFirst as jest.Mock).mockResolvedValue(null);
  (mockDb.event.count as jest.Mock).mockResolvedValue(0);
  (mockDb.event.findMany as jest.Mock).mockResolvedValue([]);
  (mockDb.event.findUnique as jest.Mock).mockResolvedValue(null);
  (mockDb.area.findMany as jest.Mock).mockResolvedValue([]);
  (mockDb.church.findMany as jest.Mock).mockResolvedValue([]);
  (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});
});

// ─── getConferenceScope unit tests ─────────────────────────────

describe("getConferenceScope", () => {
  it("returns all for superadmin with no requested conference", () => {
    expect(getConferenceScope(superadminSession.user, null)).toEqual({ kind: "all" });
  });

  it("returns requested conference for superadmin", () => {
    expect(getConferenceScope(superadminSession.user, 5)).toEqual({ kind: "conference", conferenceId: 5 });
  });

  it("returns own conference for conference_admin regardless of request", () => {
    expect(getConferenceScope(confAdminSession.user, 9)).toEqual({ kind: "conference", conferenceId: 2 });
  });

  it("returns none for unassigned conference_admin", () => {
    expect(getConferenceScope(unassignedConfSession.user, null)).toEqual({ kind: "none" });
  });

  it("returns none for pending users", () => {
    expect(getConferenceScope(pendingSession.user, null)).toEqual({ kind: "none" });
  });
});

// ─── Pending users are blocked everywhere ──────────────────────

describe("pending (unprovisioned) users get 403 on data routes", () => {
  beforeEach(() => mockGetSession.mockResolvedValue(pendingSession));

  it("GET /api/members", async () => {
    const res = await getMembers(makeRequest("http://localhost/api/members"));
    expect(res.status).toBe(403);
  });

  it("POST /api/members", async () => {
    const res = await postMember(makeRequest("http://localhost/api/members", "POST", validMemberBody));
    expect(res.status).toBe(403);
  });

  it("GET /api/members/[id]", async () => {
    const res = await getMember(makeRequest("http://localhost/api/members/1"), makeCtx("1"));
    expect(res.status).toBe(403);
  });

  it("GET /api/events", async () => {
    const res = await getEvents(makeRequest("http://localhost/api/events"));
    expect(res.status).toBe(403);
  });

  it("GET /api/events/[id]", async () => {
    const res = await getEvent(makeRequest("http://localhost/api/events/1"), makeCtx("1"));
    expect(res.status).toBe(403);
  });

  it("DELETE /api/events/[id]", async () => {
    const { DELETE } = await import("@/app/api/events/[id]/route");
    const res = await DELETE(makeRequest("http://localhost/api/events/1", "DELETE"), makeCtx("1"));
    expect(res.status).toBe(403);
  });

  it("GET /api/areas", async () => {
    const res = await getAreas(makeRequest("http://localhost/api/areas"));
    expect(res.status).toBe(403);
  });

  it("GET /api/churches", async () => {
    const res = await getChurches(makeRequest("http://localhost/api/churches"));
    expect(res.status).toBe(403);
  });

  it("GET /api/export", async () => {
    const res = await exportGet(new NextRequest("http://localhost/api/export?type=members"));
    expect(res.status).toBe(403);
  });
});

// ─── Unassigned conference_admin is blocked ────────────────────

describe("conference_admin with no conferenceId cannot read data", () => {
  beforeEach(() => mockGetSession.mockResolvedValue(unassignedConfSession));

  it("GET /api/members returns 403", async () => {
    const res = await getMembers(makeRequest("http://localhost/api/members"));
    expect(res.status).toBe(403);
  });

  it("GET /api/events returns 403 instead of all events", async () => {
    const res = await getEvents(makeRequest("http://localhost/api/events"));
    expect(res.status).toBe(403);
    expect(mockDb.event.findMany).not.toHaveBeenCalled();
  });

  it("GET /api/export returns 403", async () => {
    const res = await exportGet(new NextRequest("http://localhost/api/export?type=members"));
    expect(res.status).toBe(403);
    expect(mockDb.member.findMany).not.toHaveBeenCalled();
  });
});

// ─── Member cross-conference access ────────────────────────────

describe("member cross-conference isolation", () => {
  it("GET /api/members/[id] returns 403 for another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue({ memberId: 1, conferenceId: 1 });
    const res = await getMember(makeRequest("http://localhost/api/members/1"), makeCtx("1"));
    expect(res.status).toBe(403);
  });

  it("GET /api/members/[id] returns 200 for own conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue({ memberId: 1, conferenceId: 2 });
    const res = await getMember(makeRequest("http://localhost/api/members/1"), makeCtx("1"));
    expect(res.status).toBe(200);
  });

  it("PUT /api/members/[id] cannot move a member to another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue({ memberId: 1, conferenceId: 2 });
    const res = await putMember(
      makeRequest("http://localhost/api/members/1", "PUT", { ...validMemberBody, conferenceId: 1 }),
      makeCtx("1")
    );
    expect(res.status).toBe(403);
    expect(mockDb.member.update).not.toHaveBeenCalled();
  });

  it("GET /api/members ignores a conferenceId query param for conference_admin", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    await getMembers(makeRequest("http://localhost/api/members?conferenceId=9"));
    const countCall = (mockDb.member.count as jest.Mock).mock.calls[0][0];
    expect(countCall.where.conferenceId).toBe(2);
  });
});

// ─── Event scoping ─────────────────────────────────────────────

describe("event scoping", () => {
  it("GET /api/events/[id] returns 403 for another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.event.findUnique as jest.Mock).mockResolvedValue({ eventId: 1, conferenceId: 1 });
    const res = await getEvent(makeRequest("http://localhost/api/events/1"), makeCtx("1"));
    expect(res.status).toBe(403);
  });

  it("POST /api/events rejects conference_admin creating for another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    const res = await postEvent(
      makeRequest("http://localhost/api/events", "POST", { ...validEventBody, conferenceId: 1 })
    );
    expect(res.status).toBe(403);
    expect(mockDb.event.create).not.toHaveBeenCalled();
  });

  it("POST /api/events forces conference_admin's own conference when omitted", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.event.create as jest.Mock).mockResolvedValue({ eventId: 1, ...validEventBody, conferenceId: 2 });
    const res = await postEvent(makeRequest("http://localhost/api/events", "POST", validEventBody));
    expect(res.status).toBe(201);
    const createCall = (mockDb.event.create as jest.Mock).mock.calls[0][0];
    expect(createCall.data.conferenceId).toBe(2);
  });

  it("PUT /api/events/[id] rejects moving event to another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.event.findUnique as jest.Mock).mockResolvedValue({ eventId: 1, conferenceId: 2 });
    const res = await putEvent(
      makeRequest("http://localhost/api/events/1", "PUT", { ...validEventBody, conferenceId: 1 }),
      makeCtx("1")
    );
    expect(res.status).toBe(403);
    expect(mockDb.event.update).not.toHaveBeenCalled();
  });

  it("GET /api/events scopes conference_admin to own conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    await getEvents(makeRequest("http://localhost/api/events?conferenceId=9"));
    const countCall = (mockDb.event.count as jest.Mock).mock.calls[0][0];
    expect(countCall.where.conferenceId).toBe(2);
  });
});

// ─── Areas / Churches scoping ──────────────────────────────────

describe("areas and churches scoping", () => {
  it("GET /api/areas scopes conference_admin to own conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    await getAreas(makeRequest("http://localhost/api/areas"));
    const findCall = (mockDb.area.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where.conferenceId).toBe(2);
  });

  it("GET /api/churches scopes conference_admin to own conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    await getChurches(makeRequest("http://localhost/api/churches?activity=active"));
    const findCall = (mockDb.church.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where.conferenceId).toBe(2);
    expect(findCall.where.members?.some).toBeDefined();
  });
});

// ─── Export filters ────────────────────────────────────────────

describe("GET /api/export filters", () => {
  it("applies query filters to the export query", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);
    await exportGet(
      new NextRequest(
        "http://localhost/api/export?type=members&conferenceId=4&gender=F&component=YA&search=thabo"
      )
    );
    const findCall = (mockDb.member.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where.conferenceId).toBe(4);
    expect(findCall.where.gender).toBe("F");
    expect(findCall.where.component).toBe("YA");
    expect(findCall.where.OR).toBeDefined();
  });

  it("conference_admin cannot override conferenceId via query param", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);
    await exportGet(new NextRequest("http://localhost/api/export?type=members&conferenceId=7"));
    const findCall = (mockDb.member.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where.conferenceId).toBe(2);
  });
});
