/**
 * Zod validation schemas — replaces includes/validation.php
 *
 * Each schema mirrors the validation logic from the PHP actions/*.php files.
 * Import a schema in your API route and call .safeParse(body).
 */

import { z } from "zod";

// ─── Auth ─────────────────────────────────────────────────────
export const loginSchema = z.object({
  username: z.string().min(1, "Username required"),
  password: z.string().min(1, "Password required"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ─── Members ──────────────────────────────────────────────────
export const memberSchema = z.object({
  name: z.string().min(1, "First name required"),
  surnameName: z.string().min(1, "Surname required"),
  conferenceId: z.coerce.number().int().positive("Conference required"),
  areaId: z.coerce.number().int().positive().optional().nullable(),
  churchId: z.coerce.number().int().positive().optional().nullable(),
  memberNo: z.string().max(30).optional().nullable(),
  gender: z.enum(["M", "F"]).optional().nullable(),
  dob: z.string().optional().nullable().refine(
    (v) => !v || !isNaN(Date.parse(v)),
    "Invalid date"
  ),
  currentStatus: z.string().default("Other"),
  occupationalStatus: z.string().max(60).optional().nullable(),
  component: z.enum(["MB", "AS", "Y", "YA"]).optional().nullable(),
  joinedYpd: z.enum(["Yes", "No"]).optional().nullable(),
  fullMemberOfChurch: z.enum(["Yes", "No"]).optional().nullable(),
  eligibleToVoteConference: z.enum(["Yes", "No"]).default("No"),
  eligibleToVoteEpiscopal: z.enum(["Yes", "No"]).default("No"),
  robbed: z.enum(["Yes", "No"]).default("No"),
  yearRobbed: z.coerce.number().int().optional().nullable(),
  contact: z
    .string()
    .regex(/^[0-9+\s()-]{0,20}$/, "Invalid contact format")
    .optional()
    .nullable(),
});

export type MemberInput = z.infer<typeof memberSchema>;

// ─── Conferences ──────────────────────────────────────────────
export const conferenceSchema = z.object({
  conferenceName: z.string().min(1, "Conference name required"),
  conferencePresident: z.string().optional().nullable(),
  conferenceDirector: z.string().optional().nullable(),
});

// ─── Areas ───────────────────────────────────────────────────
export const areaSchema = z.object({
  areaName: z.string().min(1, "Area name required"),
  conferenceId: z.coerce.number().int().positive().optional().nullable(),
  areaPresidentName: z.string().optional().nullable(),
  areaDirectorName: z.string().optional().nullable(),
});

// ─── Churches ────────────────────────────────────────────────
export const churchSchema = z.object({
  localChurchName: z.string().min(1, "Church name required"),
  conferenceId: z.coerce.number().int().positive().optional().nullable(),
  areaId: z.coerce.number().int().positive().optional().nullable(),
  localChurchPresidentName: z.string().optional().nullable(),
  localChurchDirectorName: z.string().optional().nullable(),
  status: z.enum(["active", "inactive"]).default("active"),
});

// ─── Events ───────────────────────────────────────────────────
export const eventSchema = z.object({
  eventName: z.string().min(1, "Event name required"),
  conferenceId: z.coerce.number().int().positive().optional().nullable(),
  eventDate: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  attendanceCount: z.coerce.number().int().min(0).default(0),
});

// ─── Event Attendance Breakdown ───────────────────────────────
export const attendanceBreakdownSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  conferenceId: z.coerce.number().int().positive().optional().nullable(),
  areaId: z.coerce.number().int().positive().optional().nullable(),
  churchId: z.coerce.number().int().positive().optional().nullable(),
  attendanceCount: z.coerce.number().int().min(0),
  notes: z.string().optional().nullable(),
});

// ─── Media ────────────────────────────────────────────────────
export const mediaSchema = z.object({
  title: z.string().min(1, "Title required"),
  mediaType: z.enum(["image", "video", "audio"]),
  category: z.string().optional().nullable(),
  tags: z.string().optional().nullable(),
  eventTag: z.string().optional().nullable(),
  personTag: z.string().optional().nullable(),
  mediaYear: z.coerce.number().int().optional().nullable(),
  description: z.string().optional().nullable(),
  filePath: z.string().min(1, "File path required"),
});

// ─── Legacy Leaders ───────────────────────────────────────────
export const legacyLeaderSchema = z.object({
  roleType: z.enum(["Bishop", "Director", "President", "Mother Director", "Other"]),
  fullName: z.string().min(1, "Full name required"),
  conferenceName: z.string().optional().nullable(),
  startYear: z.coerce.number().int().optional().nullable(),
  endYear: z.coerce.number().int().optional().nullable(),
  descriptions: z.string().optional().nullable(),
  achievements: z.string().optional().nullable(),
});

// ─── Milestones ───────────────────────────────────────────────
export const milestoneSchema = z.object({
  title: z.string().min(1, "Title required"),
  milestoneYear: z.coerce.number().int().min(1900).max(2100),
  descriptions: z.string().optional().nullable(),
  achievements: z.string().optional().nullable(),
});

// ─── Story Pages ─────────────────────────────────────────────
export const storyPageSchema = z.object({
  title: z.string().min(1, "Title required"),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers and hyphens"),
  storyYear: z.coerce.number().int().optional().nullable(),
  status: z.enum(["draft", "published"]).default("draft"),
  content: z.string().optional().nullable(),
  mediaIdsJson: z.string().optional().nullable(),
});

// ─── Admin Users ──────────────────────────────────────────────
export const appRoleSchema = z.enum(["superadmin", "conference_admin"]);

export const createUserSchema = z.object({
  name: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: appRoleSchema,
  conferenceId: z.coerce.number().int().positive().optional().nullable(),
});

export const updateUserSchema = z.object({
  name: z.string().min(2, "Name required").optional(),
  role: appRoleSchema.optional(),
  conferenceId: z.coerce.number().int().positive().nullable().optional(),
  password: z.string().min(8, "Password must be at least 8 characters").optional(),
});

// ─── Pagination ───────────────────────────────────────────────
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(500).default(50),
});
