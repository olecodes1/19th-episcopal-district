/**
 * Tests for lib/validations.ts
 *
 * These run without a database or Next.js server — pure unit tests.
 * Run with:  npm test
 */

import {
  memberSchema,
  conferenceSchema,
  areaSchema,
  churchSchema,
  eventSchema,
  loginSchema,
  paginationSchema,
} from "@/lib/validations";

// ─── loginSchema ──────────────────────────────────────────────
describe("loginSchema", () => {
  it("accepts valid credentials", () => {
    const result = loginSchema.safeParse({ username: "admin", password: "secret" });
    expect(result.success).toBe(true);
  });

  it("rejects empty username", () => {
    const result = loginSchema.safeParse({ username: "", password: "secret" });
    expect(result.success).toBe(false);
  });

  it("rejects empty password", () => {
    const result = loginSchema.safeParse({ username: "admin", password: "" });
    expect(result.success).toBe(false);
  });
});

// ─── memberSchema ─────────────────────────────────────────────
describe("memberSchema", () => {
  const validMember = {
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

  it("accepts a valid member", () => {
    expect(memberSchema.safeParse(validMember).success).toBe(true);
  });

  it("rejects missing name", () => {
    const result = memberSchema.safeParse({ ...validMember, name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects missing surname", () => {
    const result = memberSchema.safeParse({ ...validMember, surnameName: "" });
    expect(result.success).toBe(false);
  });

  it("rejects conferenceId of 0", () => {
    const result = memberSchema.safeParse({ ...validMember, conferenceId: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects invalid gender", () => {
    const result = memberSchema.safeParse({ ...validMember, gender: "X" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid component", () => {
    const result = memberSchema.safeParse({ ...validMember, component: "INVALID" });
    expect(result.success).toBe(false);
  });

  it("accepts null optional fields", () => {
    const result = memberSchema.safeParse({
      ...validMember,
      areaId: null,
      churchId: null,
      dob: null,
      contact: null,
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid contact format", () => {
    const result = memberSchema.safeParse({ ...validMember, contact: "not-a-phone!!" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid DOB string", () => {
    const result = memberSchema.safeParse({ ...validMember, dob: "not-a-date" });
    expect(result.success).toBe(false);
  });

  it("coerces string conferenceId", () => {
    const result = memberSchema.safeParse({ ...validMember, conferenceId: "2" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.conferenceId).toBe(2);
  });
});

// ─── conferenceSchema ─────────────────────────────────────────
describe("conferenceSchema", () => {
  it("accepts valid conference", () => {
    expect(
      conferenceSchema.safeParse({ conferenceName: "Cape Conference" }).success
    ).toBe(true);
  });

  it("rejects empty name", () => {
    expect(conferenceSchema.safeParse({ conferenceName: "" }).success).toBe(false);
  });
});

// ─── areaSchema ───────────────────────────────────────────────
describe("areaSchema", () => {
  it("accepts valid area", () => {
    expect(areaSchema.safeParse({ areaName: "North Area" }).success).toBe(true);
  });

  it("rejects empty area name", () => {
    expect(areaSchema.safeParse({ areaName: "" }).success).toBe(false);
  });
});

// ─── churchSchema ─────────────────────────────────────────────
describe("churchSchema", () => {
  it("accepts valid church", () => {
    expect(churchSchema.safeParse({ localChurchName: "St. Paul AME" }).success).toBe(true);
  });

  it("rejects empty church name", () => {
    expect(churchSchema.safeParse({ localChurchName: "" }).success).toBe(false);
  });

  it("defaults status to active", () => {
    const result = churchSchema.safeParse({ localChurchName: "St. Paul AME" });
    if (result.success) expect(result.data.status).toBe("active");
  });
});

// ─── eventSchema ──────────────────────────────────────────────
describe("eventSchema", () => {
  it("accepts valid event", () => {
    expect(eventSchema.safeParse({ eventName: "Annual Conference 2025" }).success).toBe(true);
  });

  it("rejects empty event name", () => {
    expect(eventSchema.safeParse({ eventName: "" }).success).toBe(false);
  });

  it("defaults attendanceCount to 0", () => {
    const result = eventSchema.safeParse({ eventName: "Rally" });
    if (result.success) expect(result.data.attendanceCount).toBe(0);
  });

  it("coerces attendanceCount from string", () => {
    const result = eventSchema.safeParse({ eventName: "Rally", attendanceCount: "150" });
    if (result.success) expect(result.data.attendanceCount).toBe(150);
  });
});

// ─── paginationSchema ─────────────────────────────────────────
describe("paginationSchema", () => {
  it("defaults to page 1 perPage 50", () => {
    const result = paginationSchema.parse({});
    expect(result.page).toBe(1);
    expect(result.perPage).toBe(50);
  });

  it("coerces string values", () => {
    const result = paginationSchema.parse({ page: "3", perPage: "100" });
    expect(result.page).toBe(3);
    expect(result.perPage).toBe(100);
  });

  it("clamps perPage to 500 max", () => {
    const result = paginationSchema.safeParse({ perPage: 1000 });
    expect(result.success).toBe(false);
  });
});
