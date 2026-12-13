/**
 * Tests for lib/utils.ts
 */

import {
  formatDate,
  calculateAge,
  componentLabel,
  capitalize,
  buildQuery,
  truncate,
} from "@/lib/utils";

describe("formatDate", () => {
  it("returns — for null", () => {
    expect(formatDate(null)).toBe("—");
  });

  it("returns — for undefined", () => {
    expect(formatDate(undefined)).toBe("—");
  });

  it("formats a Date object", () => {
    // 1 Jan 2024 — format is locale-dependent so we just check it's a non-empty string
    const result = formatDate(new Date("2024-01-01"));
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(4);
    expect(result).toContain("2024");
  });

  it("formats an ISO string", () => {
    const result = formatDate("2024-06-15");
    expect(result).toContain("2024");
  });
});

describe("calculateAge", () => {
  it("returns null for null dob", () => {
    expect(calculateAge(null)).toBeNull();
  });

  it("calculates age correctly", () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 25);
    expect(calculateAge(dob)).toBe(25);
  });

  it("handles birthday that hasn't happened yet this year", () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 25);
    dob.setMonth(dob.getMonth() + 1); // next month → birthday hasn't happened
    const age = calculateAge(dob);
    expect(age).toBe(24);
  });
});

describe("componentLabel", () => {
  it("maps MB to Mother Sunbeam", () => {
    expect(componentLabel("MB")).toBe("Mother Sunbeam");
  });

  it("maps AS to Allen Stars", () => {
    expect(componentLabel("AS")).toBe("Allen Stars");
  });

  it("maps Y to Youth", () => {
    expect(componentLabel("Y")).toBe("Youth");
  });

  it("maps YA to Young Adults", () => {
    expect(componentLabel("YA")).toBe("Young Adults");
  });

  it("returns raw value for unknown code", () => {
    expect(componentLabel("UNKNOWN")).toBe("UNKNOWN");
  });

  it("returns — for null", () => {
    expect(componentLabel(null)).toBe("—");
  });
});

describe("capitalize", () => {
  it("capitalises first letter", () => {
    expect(capitalize("hello")).toBe("Hello");
  });

  it("lowercases the rest", () => {
    expect(capitalize("HELLO")).toBe("Hello");
  });

  it("returns empty string as-is", () => {
    expect(capitalize("")).toBe("");
  });
});

describe("buildQuery", () => {
  it("builds a query string from params", () => {
    const qs = buildQuery({ search: "thabo", page: 2 });
    expect(qs).toContain("search=thabo");
    expect(qs).toContain("page=2");
    expect(qs.startsWith("?")).toBe(true);
  });

  it("omits null values", () => {
    const qs = buildQuery({ search: "test", conferenceId: null });
    expect(qs).not.toContain("conferenceId");
  });

  it("omits empty string values", () => {
    const qs = buildQuery({ search: "", page: 1 });
    expect(qs).not.toContain("search");
  });

  it("returns empty string when all values are null", () => {
    expect(buildQuery({ a: null, b: undefined })).toBe("");
  });
});

describe("truncate", () => {
  it("does not truncate short strings", () => {
    expect(truncate("hello", 10)).toBe("hello");
  });

  it("truncates long strings with ellipsis", () => {
    const result = truncate("hello world this is a long string", 10);
    expect(result.length).toBe(10);
    expect(result.endsWith("…")).toBe(true);
  });

  it("handles exact boundary", () => {
    expect(truncate("hello", 5)).toBe("hello");
  });
});
