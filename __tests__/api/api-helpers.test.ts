/**
 * Tests for lib/api-helpers.ts
 *
 * Tests the response factories and the paginate helper.
 * This file runs in the Node environment because NextResponse is a server API.
 *
 * @jest-environment node
 */

import { paginate, ok, badRequest, unauthorized, forbidden, notFound } from "@/lib/api-helpers";

describe("paginate()", () => {
  it("calculates skip/take correctly", () => {
    const result = paginate(100, 1, 20);
    expect(result.skip).toBe(0);
    expect(result.take).toBe(20);
    expect(result.meta.totalPages).toBe(5);
  });

  it("handles page 2", () => {
    const result = paginate(100, 2, 20);
    expect(result.skip).toBe(20);
  });

  it("rounds up total pages", () => {
    const result = paginate(101, 1, 20);
    expect(result.meta.totalPages).toBe(6);
  });

  it("returns correct meta", () => {
    const result = paginate(45, 3, 10);
    expect(result.meta).toEqual({ page: 3, perPage: 10, total: 45, totalPages: 5 });
  });
});

describe("response helpers", () => {
  it("ok() returns 200", async () => {
    const res = ok({ id: 1 });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data.id).toBe(1);
  });

  it("badRequest() returns 400", async () => {
    const res = badRequest("bad input");
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.message).toBe("bad input");
  });

  it("unauthorized() returns 401", async () => {
    const res = unauthorized();
    expect(res.status).toBe(401);
  });

  it("forbidden() returns 403", async () => {
    const res = forbidden();
    expect(res.status).toBe(403);
  });

  it("notFound() returns 404", async () => {
    const res = notFound("Member not found");
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.message).toBe("Member not found");
  });
});
