/**
 * Integration tests — Members API flow
 *
 * These tests exercise the full request → validation → Prisma → response
 * pipeline by calling the route handlers directly with mocked DB and auth.
 *
 * Database and auth are mocked so no live server is needed.
 *
 * @jest-environment node
 */

// ─── Mocks (must come before imports) ─────────────────────────

jest.mock("@/lib/db", () => ({
  db: {
    member: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    deletedItem: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn(),
  },
}));

jest.mock("@/lib/auth", () => ({
  getSession: jest.fn(),
}));

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { GET as getMembers, POST as postMember } from "@/app/api/members/route";
import { GET as getMember, PUT as putMember, DELETE as deleteMember } from "@/app/api/members/[id]/route";

const mockDb = db as jest.Mocked<typeof db>;
const mockGetSession = getSession as jest.MockedFunction<typeof getSession>;

// ─── Helpers ──────────────────────────────────────────────────

function makeRequest(
  url: string,
  method = "GET",
  body?: unknown
): Request {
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

const validMemberBody = {
  name: "Thabo",
  surnameName: "Dlamini",
  conferenceId: 1,
  gender: "M",
  component: "Y",
  joinedYpd: "Yes",
  fullMemberOfChurch: "No",
  eligibleToVoteConference: "No",
  eligibleToVoteEpiscopal: "No",
  robbed: "No",
};

// ─── GET /api/members ─────────────────────────────────────────

describe("GET /api/members", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (mockDb.member.count as jest.Mock).mockResolvedValue(0);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);
  });

  it("returns 401 when not authenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await getMembers(makeRequest("http://localhost/api/members"));
    expect(res.status).toBe(401);
  });

  it("returns 200 with members list for superadmin", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.count as jest.Mock).mockResolvedValue(2);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([
      { memberId: 1, name: "Thabo", surnameName: "Dlamini" },
      { memberId: 2, name: "Sipho", surnameName: "Nkosi" },
    ]);
    const res = await getMembers(makeRequest("http://localhost/api/members"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.members).toHaveLength(2);
    expect(body.data.meta.total).toBe(2);
  });

  it("scopes query to conference for conference_admin", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.member.count as jest.Mock).mockResolvedValue(0);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);

    await getMembers(makeRequest("http://localhost/api/members"));

    const countCall = (mockDb.member.count as jest.Mock).mock.calls[0][0];
    expect(countCall.where.conferenceId).toBe(2);
  });

  it("superadmin can filter by conferenceId via query param", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.count as jest.Mock).mockResolvedValue(0);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);

    await getMembers(makeRequest("http://localhost/api/members?conferenceId=5"));

    const countCall = (mockDb.member.count as jest.Mock).mock.calls[0][0];
    expect(countCall.where.conferenceId).toBe(5);
  });

  it("supports search filter in where clause", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.count as jest.Mock).mockResolvedValue(0);
    (mockDb.member.findMany as jest.Mock).mockResolvedValue([]);

    await getMembers(makeRequest("http://localhost/api/members?search=thabo"));

    const countCall = (mockDb.member.count as jest.Mock).mock.calls[0][0];
    expect(countCall.where.OR).toBeDefined();
  });
});

// ─── POST /api/members ────────────────────────────────────────

describe("POST /api/members", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue(null); // no duplicate
    (mockDb.member.create as jest.Mock).mockResolvedValue({ memberId: 10, ...validMemberBody });
    (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});
  });

  it("returns 401 when not authenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await postMember(makeRequest("http://localhost/api/members", "POST", validMemberBody));
    expect(res.status).toBe(401);
  });

  it("creates a member and returns 201 for superadmin", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    const res = await postMember(makeRequest("http://localhost/api/members", "POST", validMemberBody));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data.memberId).toBe(10);
  });

  it("returns 400 for missing required fields", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    const res = await postMember(makeRequest("http://localhost/api/members", "POST", { name: "" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.ok).toBe(false);
  });

  it("conference_admin cannot add member to another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession); // conferenceId=2
    const res = await postMember(
      makeRequest("http://localhost/api/members", "POST", { ...validMemberBody, conferenceId: 1 })
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.message).toContain("own conference");
  });

  it("conference_admin can add member to their own conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    const res = await postMember(
      makeRequest("http://localhost/api/members", "POST", { ...validMemberBody, conferenceId: 2 })
    );
    expect(res.status).toBe(201);
  });

  it("rejects duplicate member (same name, DOB, church)", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue({ memberId: 5 }); // dup found
    const bodyWithChurchAndDob = { ...validMemberBody, churchId: 3, dob: "2005-01-01" };
    const res = await postMember(
      makeRequest("http://localhost/api/members", "POST", bodyWithChurchAndDob)
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.message).toContain("already exists");
  });
});

// ─── GET /api/members/[id] ────────────────────────────────────

describe("GET /api/members/[id]", () => {
  it("returns 401 when not authenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await getMember(makeRequest("http://localhost/api/members/1"), makeCtx("1"));
    expect(res.status).toBe(401);
  });

  it("returns 404 when member not found", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue(null);
    const res = await getMember(makeRequest("http://localhost/api/members/999"), makeCtx("999"));
    expect(res.status).toBe(404);
  });

  it("returns member data when found", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue({ memberId: 1, name: "Thabo", surnameName: "Dlamini" });
    const res = await getMember(makeRequest("http://localhost/api/members/1"), makeCtx("1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.memberId).toBe(1);
  });
});

// ─── PUT /api/members/[id] ────────────────────────────────────

describe("PUT /api/members/[id]", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});
  });

  it("returns 403 when conference_admin edits a member from another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession); // conferenceId=2
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue({ memberId: 1, conferenceId: 1 }); // different conf
    const res = await putMember(
      makeRequest("http://localhost/api/members/1", "PUT", validMemberBody),
      makeCtx("1")
    );
    expect(res.status).toBe(403);
  });

  it("allows conference_admin to edit a member in their own conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue({ memberId: 1, conferenceId: 2 });
    (mockDb.member.update as jest.Mock).mockResolvedValue({ memberId: 1, ...validMemberBody, conferenceId: 2 });
    const res = await putMember(
      makeRequest("http://localhost/api/members/1", "PUT", { ...validMemberBody, conferenceId: 2 }),
      makeCtx("1")
    );
    expect(res.status).toBe(200);
  });
});

// ─── DELETE /api/members/[id] ─────────────────────────────────

describe("DELETE /api/members/[id]", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (mockDb.auditLog.create as jest.Mock).mockResolvedValue({});
  });

  it("returns 403 when conference_admin deletes a member from another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue({ memberId: 1, conferenceId: 1 });
    const res = await deleteMember(makeRequest("http://localhost/api/members/1", "DELETE"), makeCtx("1"));
    expect(res.status).toBe(403);
  });

  it("soft-deletes the member and creates a DeletedItem record", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    const existing = { memberId: 1, conferenceId: 1, name: "Thabo", surnameName: "Dlamini" };
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue(existing);
    (mockDb.$transaction as jest.Mock).mockResolvedValue([]);

    const res = await deleteMember(makeRequest("http://localhost/api/members/1", "DELETE"), makeCtx("1"));
    expect(res.status).toBe(204);

    // Verify $transaction was called (soft-delete + recycle bin entry)
    expect(mockDb.$transaction).toHaveBeenCalledTimes(1);
    const txArgs = (mockDb.$transaction as jest.Mock).mock.calls[0][0];
    expect(Array.isArray(txArgs)).toBe(true);
    expect(txArgs).toHaveLength(2);
  });

  it("returns 404 when member does not exist", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.member.findFirst as jest.Mock).mockResolvedValue(null);
    const res = await deleteMember(makeRequest("http://localhost/api/members/999", "DELETE"), makeCtx("999"));
    expect(res.status).toBe(404);
  });
});
