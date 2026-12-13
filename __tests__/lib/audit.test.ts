/**
 * Tests for lib/audit.ts — fromRequest helper.
 *
 * auditLog() writes to the DB and is covered by integration tests.
 * fromRequest() is a pure function and is tested here.
 *
 * We build a minimal Request-shaped object instead of using the real
 * Web API Request, because Jest runs in jsdom which doesn't ship it.
 */

import { fromRequest } from "@/lib/audit";

/** Minimal object that satisfies the parts of Request that fromRequest uses. */
function makeRequest(
  url: string,
  method = "GET",
  headers: Record<string, string> = {}
) {
  return {
    url,
    method,
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null,
    },
  } as unknown as Request;
}

describe("fromRequest", () => {
  it("populates action, method, and path from the request", () => {
    const req = makeRequest("http://localhost:3000/api/members?search=dlamini");
    const entry = fromRequest(req, null, "LIST_MEMBERS");

    expect(entry.action).toBe("LIST_MEMBERS");
    expect(entry.path).toBe("/api/members?search=dlamini");
    expect(entry.method).toBe("GET");
  });

  it("sets username from user email", () => {
    const req = makeRequest("http://localhost:3000/api/members", "POST");
    const entry = fromRequest(
      req,
      { email: "admin@19thed.org", role: "superadmin" },
      "CREATE_MEMBER"
    );

    expect(entry.username).toBe("admin@19thed.org");
    expect(entry.role).toBe("superadmin");
  });

  it("falls back to name when email is absent", () => {
    const req = makeRequest("http://localhost:3000/api/members", "POST");
    const entry = fromRequest(
      req,
      { name: "Super Admin", role: "superadmin" },
      "CREATE_MEMBER"
    );

    expect(entry.username).toBe("Super Admin");
  });

  it("handles null user gracefully", () => {
    const req = makeRequest("http://localhost:3000/api/health");
    const entry = fromRequest(req, null, "HEALTH_CHECK");

    expect(entry.username).toBeUndefined();
    expect(entry.role).toBeUndefined();
  });

  it("extracts x-forwarded-for as the IP address", () => {
    const req = makeRequest("http://localhost:3000/api/members", "GET", {
      "x-forwarded-for": "41.185.8.200",
    });
    const entry = fromRequest(req, null, "LIST_MEMBERS");

    expect(entry.ipAddress).toBe("41.185.8.200");
  });

  it("falls back to x-real-ip when x-forwarded-for is absent", () => {
    const req = makeRequest("http://localhost:3000/api/members", "GET", {
      "x-real-ip": "41.185.8.201",
    });
    const entry = fromRequest(req, null, "LIST_MEMBERS");

    expect(entry.ipAddress).toBe("41.185.8.201");
  });

  it("sets ipAddress to undefined when no IP headers are present", () => {
    const req = makeRequest("http://localhost:3000/api/health");
    const entry = fromRequest(req, null, "HEALTH_CHECK");

    expect(entry.ipAddress).toBeUndefined();
  });

  it("includes an optional detail string when provided", () => {
    const req = makeRequest("http://localhost:3000/api/members/5", "DELETE");
    const entry = fromRequest(req, null, "DELETE_MEMBER", "member_id=5");

    expect(entry.detail).toBe("member_id=5");
  });

  it("omits detail when not provided", () => {
    const req = makeRequest("http://localhost:3000/api/health");
    const entry = fromRequest(req, null, "HEALTH_CHECK");

    expect(entry.detail).toBeUndefined();
  });
});
