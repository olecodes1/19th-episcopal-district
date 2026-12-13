"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Conference { conferenceId: number; conferenceName: string; }
interface Area { areaId: number; areaName: string | null; conferenceId: number | null; }
interface Church { churchId: number; localChurchName: string; areaId: number | null; conferenceId: number | null; }

interface Props {
  conferences: Conference[];
  areas: Area[];
  churches: Church[];
  userRole: string;
  userConferenceId: number | null;
  defaultValues?: Record<string, unknown>;
  memberId?: number;
}

export default function MemberForm({
  conferences,
  areas,
  churches,
  userRole,
  userConferenceId,
  defaultValues = {},
  memberId,
}: Props) {
  const router = useRouter();
  const isEdit = !!memberId;

  const [form, setForm] = useState({
    name: (defaultValues.name as string) ?? "",
    surnameName: (defaultValues.surnameName as string) ?? "",
    conferenceId: (defaultValues.conferenceId as string) ?? (userConferenceId ? String(userConferenceId) : ""),
    areaId: (defaultValues.areaId as string) ?? "",
    churchId: (defaultValues.churchId as string) ?? "",
    memberNo: (defaultValues.memberNo as string) ?? "",
    gender: (defaultValues.gender as string) ?? "",
    dob: (defaultValues.dob as string) ?? "",
    currentStatus: (defaultValues.currentStatus as string) ?? "Other",
    occupationalStatus: (defaultValues.occupationalStatus as string) ?? "",
    component: (defaultValues.component as string) ?? "",
    joinedYpd: (defaultValues.joinedYpd as string) ?? "",
    fullMemberOfChurch: (defaultValues.fullMemberOfChurch as string) ?? "",
    eligibleToVoteConference: (defaultValues.eligibleToVoteConference as string) ?? "No",
    eligibleToVoteEpiscopal: (defaultValues.eligibleToVoteEpiscopal as string) ?? "No",
    robbed: (defaultValues.robbed as string) ?? "No",
    yearRobbed: (defaultValues.yearRobbed as string) ?? "",
    contact: (defaultValues.contact as string) ?? "",
  });

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredAreas = areas.filter(
    (a) => !form.conferenceId || a.conferenceId === parseInt(form.conferenceId)
  );
  const filteredChurches = churches.filter(
    (c) =>
      (!form.conferenceId || c.conferenceId === parseInt(form.conferenceId)) &&
      (!form.areaId || c.areaId === parseInt(form.areaId))
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload = {
      ...form,
      conferenceId: form.conferenceId ? parseInt(form.conferenceId) : null,
      areaId: form.areaId ? parseInt(form.areaId) : null,
      churchId: form.churchId ? parseInt(form.churchId) : null,
      yearRobbed: form.yearRobbed ? parseInt(form.yearRobbed) : null,
      gender: form.gender || null,
      component: form.component || null,
      joinedYpd: form.joinedYpd || null,
      fullMemberOfChurch: form.fullMemberOfChurch || null,
      dob: form.dob || null,
      contact: form.contact || null,
    };

    const url = isEdit ? `/api/members/${memberId}` : "/api/members";
    const method = isEdit ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.message ?? "Something went wrong. Please try again.");
      return;
    }

    router.push("/admin/members");
    router.refresh();
  }

  const f = (k: keyof typeof form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [k]: e.target.value })),
  });

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Name */}
        <div>
          <label className="field-label">First Name *</label>
          <input {...f("name")} className="field-input" required placeholder="e.g. Thabo" />
        </div>
        <div>
          <label className="field-label">Surname *</label>
          <input {...f("surnameName")} className="field-input" required placeholder="e.g. Dlamini" />
        </div>

        {/* Conference */}
        <div>
          <label className="field-label">Conference *</label>
          <select
            {...f("conferenceId")}
            className="field-input"
            required
            disabled={userRole === "conference_admin"}
            onChange={(e) => setForm((p) => ({ ...p, conferenceId: e.target.value, areaId: "", churchId: "" }))}
          >
            <option value="">Select conference…</option>
            {conferences.map((c) => (
              <option key={c.conferenceId} value={c.conferenceId}>{c.conferenceName}</option>
            ))}
          </select>
        </div>

        {/* Area */}
        <div>
          <label className="field-label">Area</label>
          <select {...f("areaId")} className="field-input" onChange={(e) => setForm((p) => ({ ...p, areaId: e.target.value, churchId: "" }))}>
            <option value="">Select area…</option>
            {filteredAreas.map((a) => (
              <option key={a.areaId} value={a.areaId}>{a.areaName}</option>
            ))}
          </select>
        </div>

        {/* Church */}
        <div>
          <label className="field-label">Church</label>
          <select {...f("churchId")} className="field-input">
            <option value="">Select church…</option>
            {filteredChurches.map((c) => (
              <option key={c.churchId} value={c.churchId}>{c.localChurchName}</option>
            ))}
          </select>
        </div>

        {/* Member No */}
        <div>
          <label className="field-label">Member No.</label>
          <input {...f("memberNo")} className="field-input" placeholder="Optional" />
        </div>

        {/* Gender */}
        <div>
          <label className="field-label">Gender</label>
          <select {...f("gender")} className="field-input">
            <option value="">Select…</option>
            <option value="M">Male</option>
            <option value="F">Female</option>
          </select>
        </div>

        {/* DOB */}
        <div>
          <label className="field-label">Date of Birth</label>
          <input type="date" {...f("dob")} className="field-input" />
        </div>

        {/* Component */}
        <div>
          <label className="field-label">Component</label>
          <select {...f("component")} className="field-input">
            <option value="">Select…</option>
            <option value="MB">Mother Sunbeam</option>
            <option value="AS">Allen Stars</option>
            <option value="Y">Youth</option>
            <option value="YA">Young Adults</option>
          </select>
        </div>

        {/* Contact */}
        <div>
          <label className="field-label">Contact</label>
          <input {...f("contact")} className="field-input" placeholder="+27 xx xxx xxxx" />
        </div>

        {/* Joined YPD */}
        <div>
          <label className="field-label">Joined YPD?</label>
          <select {...f("joinedYpd")} className="field-input">
            <option value="">—</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>

        {/* Full member of church */}
        <div>
          <label className="field-label">Full Member of Church?</label>
          <select {...f("fullMemberOfChurch")} className="field-input">
            <option value="">—</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>

        {/* Eligible to vote — conference */}
        <div>
          <label className="field-label">Eligible to Vote at Conference?</label>
          <select {...f("eligibleToVoteConference")} className="field-input">
            <option value="No">No</option>
            <option value="Yes">Yes</option>
          </select>
        </div>

        {/* Eligible to vote — episcopal */}
        <div>
          <label className="field-label">Eligible to Vote at Episcopal?</label>
          <select {...f("eligibleToVoteEpiscopal")} className="field-input">
            <option value="No">No</option>
            <option value="Yes">Yes</option>
          </select>
        </div>

        {/* Robed */}
        <div>
          <label className="field-label">Robed?</label>
          <select {...f("robbed")} className="field-input">
            <option value="No">No</option>
            <option value="Yes">Yes</option>
          </select>
        </div>

        {form.robbed === "Yes" && (
          <div>
            <label className="field-label">Year Robed</label>
            <input type="number" {...f("yearRobbed")} className="field-input" min="1900" max="2100" />
          </div>
        )}

        {/* Occupational status */}
        <div className="md:col-span-2">
          <label className="field-label">Occupational Status</label>
          <input {...f("occupationalStatus")} className="field-input" placeholder="e.g. Student, Employed, Unemployed" />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Save Changes" : "Add Member"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/members")}
          className="btn-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
