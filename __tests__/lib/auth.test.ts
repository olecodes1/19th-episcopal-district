/**
 * Tests for lib/auth/roles.ts and lib/auth/index.ts
 *
 * These tests mock Prisma and @neon/auth so they run entirely in-memory
 * with no database or server required.
 *
 * Run with:  npm test
 */

import { canManageConference, type AppUser } from "@/lib/auth/roles";
import { changePasswordSchema } from "@/lib/validations";

// ─── canManageConference ──────────────────────────────────────

describe("canManageConference", () => {
  const superadmin: AppUser = { id: "uuid-1", role: "superadmin", conferenceId: null };
  const confAdmin: AppUser  = { id: "uuid-2", role: "conference_admin", conferenceId: 3 };

  it("superadmin can manage any conference", () => {
    expect(canManageConference(superadmin, 1)).toBe(true);
    expect(canManageConference(superadmin, 3)).toBe(true);
    expect(canManageConference(superadmin, 99)).toBe(true);
  });

  it("conference_admin can manage their own conference", () => {
    expect(canManageConference(confAdmin, 3)).toBe(true);
  });

  it("conference_admin cannot manage a different conference", () => {
    expect(canManageConference(confAdmin, 1)).toBe(false);
    expect(canManageConference(confAdmin, 4)).toBe(false);
  });

  it("conference_admin with null conferenceId cannot manage any conference", () => {
    const noConf: AppUser = { id: "uuid-3", role: "conference_admin", conferenceId: null };
    expect(canManageConference(noConf, 1)).toBe(false);
  });
});

// ─── changePasswordSchema (auth-related validation) ──────────

describe("changePasswordSchema", () => {
  it("accepts matching passwords of sufficient length", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "oldpass1",
      newPassword:     "newpass123",
      confirmPassword: "newpass123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects when new password is too short", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "oldpass1",
      newPassword:     "short",
      confirmPassword: "short",
    });
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain("8 characters");
  });

  it("rejects when passwords do not match", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "oldpass1",
      newPassword:     "newpass123",
      confirmPassword: "different1",
    });
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain("do not match");
  });

  it("rejects when currentPassword is empty", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "",
      newPassword:     "newpass123",
      confirmPassword: "newpass123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects when confirmPassword is empty", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "oldpass1",
      newPassword:     "newpass123",
      confirmPassword: "",
    });
    expect(result.success).toBe(false);
  });
});
