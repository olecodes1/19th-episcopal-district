/**
 * Integration tests — Events API flow
 *
 * @jest-environment node
 */

jest.mock("@/lib/db", () => ({
  db: {
    event: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    auditLog: { create: jest.fn() },
  },
}));

jest.mock("@/lib/auth", () => ({
  getSession: jest.fn(),
}));

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { GET as getEvents, POST as postEvent } from "@/app/api/events/route";
import { GET as getEvent, PUT as putEvent, DELETE as deleteEvent } from "@/app/api/events/[id]/route";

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
  user: { id: "uuid-conf", email: "conf@test.com", name: "Conf", role: "conference_admin" as const, conferenceId: 3 },
};

const validEventBody = { eventName: "Annual Rally 2025", attendanceCount: 200 };

// ─── GET /api/events ──────────────────────────────────────────

describe("GET /api/events", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (mockDb.event.count as jest.Mock).mockResolvedValue(0);
    (mockDb.event.findMany as jest.Mock).mockResolvedValue([]);
  });

  it("returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await getEvents(makeRequest("http://localhost/api/events"));
    expect(res.status).toBe(401);
  });

  it("scopes to conference for conference_admin", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    await getEvents(makeRequest("http://localhost/api/events"));
    const countCall = (mockDb.event.count as jest.Mock).mock.calls[0][0];
    expect(countCall.where.conferenceId).toBe(3);
  });

  it("superadmin can see all events", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.event.count as jest.Mock).mockResolvedValue(3);
    (mockDb.event.findMany as jest.Mock).mockResolvedValue([
      { eventId: 1, eventName: "Rally" },
      { eventId: 2, eventName: "Congress" },
    ]);
    const res = await getEvents(makeRequest("http://localhost/api/events"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.meta.total).toBe(3);
  });
});

// ─── POST /api/events ─────────────────────────────────────────

describe("POST /api/events", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (mockDb.event.create as jest.Mock).mockResolvedValue({ eventId: 1, ...validEventBody });
  });

  it("returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await postEvent(makeRequest("http://localhost/api/events", "POST", validEventBody));
    expect(res.status).toBe(401);
  });

  it("creates an event and returns 201", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    const res = await postEvent(makeRequest("http://localhost/api/events", "POST", validEventBody));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data.eventId).toBe(1);
  });

  it("returns 400 for missing event name", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    const res = await postEvent(makeRequest("http://localhost/api/events", "POST", { attendanceCount: 10 }));
    expect(res.status).toBe(400);
  });
});

// ─── GET /api/events/[id] ─────────────────────────────────────

describe("GET /api/events/[id]", () => {
  it("returns 404 when event not found", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.event.findUnique as jest.Mock).mockResolvedValue(null);
    const res = await getEvent(makeRequest("http://localhost/api/events/999"), makeCtx("999"));
    expect(res.status).toBe(404);
  });

  it("returns event data", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.event.findUnique as jest.Mock).mockResolvedValue({ eventId: 1, eventName: "Rally", breakdowns: [] });
    const res = await getEvent(makeRequest("http://localhost/api/events/1"), makeCtx("1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.eventId).toBe(1);
  });
});

// ─── PUT /api/events/[id] ─────────────────────────────────────

describe("PUT /api/events/[id]", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await putEvent(makeRequest("http://localhost/api/events/1", "PUT", validEventBody), makeCtx("1"));
    expect(res.status).toBe(401);
  });

  it("returns 404 when event does not exist", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.event.findUnique as jest.Mock).mockResolvedValue(null);
    const res = await putEvent(makeRequest("http://localhost/api/events/1", "PUT", validEventBody), makeCtx("1"));
    expect(res.status).toBe(404);
  });

  it("returns 403 when conference_admin updates event in another conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession); // conferenceId=3
    (mockDb.event.findUnique as jest.Mock).mockResolvedValue({ eventId: 1, conferenceId: 1 });
    const res = await putEvent(makeRequest("http://localhost/api/events/1", "PUT", validEventBody), makeCtx("1"));
    expect(res.status).toBe(403);
  });

  it("allows conference_admin to update event in their own conference", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    (mockDb.event.findUnique as jest.Mock).mockResolvedValue({ eventId: 1, conferenceId: 3 });
    (mockDb.event.update as jest.Mock).mockResolvedValue({ eventId: 1, ...validEventBody, conferenceId: 3 });
    const res = await putEvent(
      makeRequest("http://localhost/api/events/1", "PUT", validEventBody),
      makeCtx("1")
    );
    expect(res.status).toBe(200);
  });

  it("allows superadmin to update any event", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.event.findUnique as jest.Mock).mockResolvedValue({ eventId: 1, conferenceId: 7 });
    (mockDb.event.update as jest.Mock).mockResolvedValue({ eventId: 1, ...validEventBody });
    const res = await putEvent(makeRequest("http://localhost/api/events/1", "PUT", validEventBody), makeCtx("1"));
    expect(res.status).toBe(200);
  });
});

// ─── DELETE /api/events/[id] ──────────────────────────────────

describe("DELETE /api/events/[id]", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 403 when conference_admin tries to delete", async () => {
    mockGetSession.mockResolvedValue(confAdminSession);
    const res = await deleteEvent(makeRequest("http://localhost/api/events/1", "DELETE"), makeCtx("1"));
    expect(res.status).toBe(403);
  });

  it("allows superadmin to delete", async () => {
    mockGetSession.mockResolvedValue(superadminSession);
    (mockDb.event.delete as jest.Mock).mockResolvedValue({});
    const res = await deleteEvent(makeRequest("http://localhost/api/events/1", "DELETE"), makeCtx("1"));
    expect(res.status).toBe(204);
  });
});
