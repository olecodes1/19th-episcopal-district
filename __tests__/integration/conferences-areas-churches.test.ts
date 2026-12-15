/**
 * Integration tests — Conferences, Areas, Churches API flows
 *
 * @jest-environment node
 */

jest.mock("@/lib/db", () => ({
  db: {
    conference: { findMany: jest.fn(), create: jest.fn() },
    area:       { findMany: jest.fn(), create: jest.fn() },
    church:     { findMany: jest.fn(), create: jest.fn() },
  },
}));

jest.mock("@/lib/auth", () => ({
  getSession: jest.fn(),
}));

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { GET as getConferences, POST as postConference } from "@/app/api/conferences/route";
import { GET as getAreas, POST as postArea } from "@/app/api/areas/route";
import { GET as getChurches, POST as postChurch } from "@/app/api/churches/route";

const mockDb = db as jest.Mocked<typeof db>;
const mockGetSession = getSession as jest.MockedFunction<typeof getSession>;

function makeRequest(url: string, method = "GET", body?: unknown): Request {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const superadminSession = {
  user: { id: "uuid-1", email: "s@test.com", name: "S", role: "superadmin" as const, conferenceId: null },
};
const confAdminSession = {
  user: { id: "uuid-2", email: "c@test.com", name: "C", role: "conference_admin" as const, conferenceId: 2 },
};

// ─── Conferences ──────────────────────────────────────────────

describe("GET /api/conferences", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await getConferences(makeRequest("http://localhost/api/conferences") as never);
    expect(res.status).toBe(401);
  });

  it("returns all conferences for any authenticated user", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.conference.findMany as jest.Mock).mockResolvedValue([
      { conferenceId: 1, conferenceName: "Cape Conference" },
      { conferenceId: 2, conferenceName: "Natal Conference" },
    ]);
    const res = await getConferences(makeRequest("http://localhost/api/conferences") as never);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveLength(2);
  });
});

describe("POST /api/conferences", () => {
  it("returns 403 when conference_admin tries to create a conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    const res = await postConference(
      makeRequest("http://localhost/api/conferences", "POST", { conferenceName: "New Conf" })
    );
    expect(res.status).toBe(403);
  });

  it("allows superadmin to create a conference", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.conference.create as jest.Mock).mockResolvedValue({ conferenceId: 5, conferenceName: "New Conf" });
    const res = await postConference(
      makeRequest("http://localhost/api/conferences", "POST", { conferenceName: "New Conf" })
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data.conferenceName).toBe("New Conf");
  });

  it("returns 400 for empty conference name", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    const res = await postConference(
      makeRequest("http://localhost/api/conferences", "POST", { conferenceName: "" })
    );
    expect(res.status).toBe(400);
  });
});

// ─── Areas ────────────────────────────────────────────────────

describe("GET /api/areas", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await getAreas(makeRequest("http://localhost/api/areas"));
    expect(res.status).toBe(401);
  });

  it("filters by conferenceId when provided", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.area.findMany as jest.Mock).mockResolvedValue([]);
    await getAreas(makeRequest("http://localhost/api/areas?conferenceId=3"));
    const findCall = (mockDb.area.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where.conferenceId).toBe(3);
  });

  it("returns all areas when no conferenceId is provided", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.area.findMany as jest.Mock).mockResolvedValue([]);
    await getAreas(makeRequest("http://localhost/api/areas"));
    const findCall = (mockDb.area.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where).toEqual({});
  });
});

describe("POST /api/areas", () => {
  it("creates an area with districtId 19", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.area.create as jest.Mock).mockResolvedValue({ areaId: 1, areaName: "North Area", districtId: 19 });
    const res = await postArea(
      makeRequest("http://localhost/api/areas", "POST", { areaName: "North Area" })
    );
    expect(res.status).toBe(201);
    const createCall = (mockDb.area.create as jest.Mock).mock.calls[0][0];
    expect(createCall.data.districtId).toBe(19);
  });

  it("returns 400 for empty area name", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    const res = await postArea(
      makeRequest("http://localhost/api/areas", "POST", { areaName: "" })
    );
    expect(res.status).toBe(400);
  });
});

// ─── Churches ─────────────────────────────────────────────────

describe("GET /api/churches", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await getChurches(makeRequest("http://localhost/api/churches"));
    expect(res.status).toBe(401);
  });

  it("passes activity=active filter to DB as a members.some condition", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.church.findMany as jest.Mock).mockResolvedValue([]);
    await getChurches(makeRequest("http://localhost/api/churches?activity=active"));
    const findCall = (mockDb.church.findMany as jest.Mock).mock.calls[0][0];
    // Should use members.some — not post-filter in JS
    expect(findCall.where.members?.some).toBeDefined();
    expect(findCall.where.members?.none).toBeUndefined();
  });

  it("passes activity=inactive filter to DB as a members.none condition", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.church.findMany as jest.Mock).mockResolvedValue([]);
    await getChurches(makeRequest("http://localhost/api/churches?activity=inactive"));
    const findCall = (mockDb.church.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where.members?.none).toBeDefined();
    expect(findCall.where.members?.some).toBeUndefined();
  });

  it("does not add members filter when activity is not provided", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.church.findMany as jest.Mock).mockResolvedValue([]);
    await getChurches(makeRequest("http://localhost/api/churches"));
    const findCall = (mockDb.church.findMany as jest.Mock).mock.calls[0][0];
    expect(findCall.where.members).toBeUndefined();
  });
});

describe("POST /api/churches", () => {
  it("creates a church with districtId 19", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.church.create as jest.Mock).mockResolvedValue({ churchId: 1, localChurchName: "St. Paul AME", districtId: 19 });
    const res = await postChurch(
      makeRequest("http://localhost/api/churches", "POST", { localChurchName: "St. Paul AME" })
    );
    expect(res.status).toBe(201);
    const createCall = (mockDb.church.create as jest.Mock).mock.calls[0][0];
    expect(createCall.data.districtId).toBe(19);
  });
});
