"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface BreakdownRow {
  breakdownId: number;
  conferenceId: number | null;
  areaId: number | null;
  churchId: number | null;
  attendanceCount: number;
  notes: string | null;
  church: { localChurchName: string; conferenceId: number | null; areaId: number | null } | null;
}

interface Props {
  eventId: number;
  breakdowns: BreakdownRow[];
  conferences: { conferenceId: number; conferenceName: string }[];
  areas: { areaId: number; areaName: string | null; conferenceId: number | null }[];
  churches: { churchId: number; localChurchName: string; conferenceId: number | null }[];
  canChooseConference: boolean;
  userConferenceId: number | null;
}

const empty = { conferenceId: "", areaId: "", churchId: "", attendanceCount: "", notes: "" };

export default function BreakdownManager({ eventId, breakdowns, conferences, areas, churches, canChooseConference, userConferenceId }: Props) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const scopedAreas = areas.filter((a) =>
    canChooseConference ? true : a.conferenceId === userConferenceId
  );
  const scopedChurches = churches.filter((c) =>
    canChooseConference ? true : c.conferenceId === userConferenceId
  );

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/events/${eventId}/breakdowns`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conferenceId: form.conferenceId ? parseInt(form.conferenceId) : null,
        areaId: form.areaId ? parseInt(form.areaId) : null,
        churchId: form.churchId ? parseInt(form.churchId) : null,
        attendanceCount: parseInt(form.attendanceCount) || 0,
        notes: form.notes || null,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Save failed");
      return;
    }
    setModalOpen(false);
    setForm(empty);
    router.refresh();
  }

  async function remove(b: BreakdownRow) {
    if (!confirm("Remove this attendance breakdown?")) return;
    const res = await fetch(`/api/events/breakdowns/${b.breakdownId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      alert(data?.error ?? "Delete failed");
      return;
    }
    router.refresh();
  }

  const total = breakdowns.reduce((s, b) => s + b.attendanceCount, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-slate-500">
          {breakdowns.length} breakdown{breakdowns.length === 1 ? "" : "s"} · {total.toLocaleString()} attendees recorded
        </p>
        <button onClick={() => setModalOpen(true)} className="btn-secondary text-xs py-1.5">
          <Plus size={14} /> Add Breakdown
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Church</th>
                <th className="px-4 py-3">Conference</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3 text-right">Attendance</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {breakdowns.map((b) => {
                const conf = conferences.find((c) => c.conferenceId === b.conferenceId);
                const area = scopedAreas.find((a) => a.areaId === b.areaId);
                return (
                  <tr key={b.breakdownId} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {b.church?.localChurchName ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{conf?.conferenceName ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{area?.areaName ?? "—"}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-700">{b.attendanceCount}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{b.notes ?? ""}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => remove(b)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600" title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {breakdowns.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No breakdowns recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Attendance Breakdown">
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          {canChooseConference && (
            <div>
              <label className="field-label">Conference</label>
              <select className="field-input" value={form.conferenceId} onChange={(e) => setForm({ ...form, conferenceId: e.target.value, areaId: "", churchId: "" })}>
                <option value="">— None —</option>
                {conferences.map((c) => (
                  <option key={c.conferenceId} value={c.conferenceId}>{c.conferenceName}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="field-label">Church</label>
            <select className="field-input" value={form.churchId} onChange={(e) => setForm({ ...form, churchId: e.target.value })}>
              <option value="">— Select church —</option>
              {scopedChurches.map((c) => (
                <option key={c.churchId} value={c.churchId}>{c.localChurchName}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="field-label">Area</label>
              <select className="field-input" value={form.areaId} onChange={(e) => setForm({ ...form, areaId: e.target.value })}>
                <option value="">— None —</option>
                {scopedAreas.map((a) => (
                  <option key={a.areaId} value={a.areaId}>{a.areaName ?? `Area ${a.areaId}`}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Attendance *</label>
              <input type="number" min={0} required className="field-input" value={form.attendanceCount} onChange={(e) => setForm({ ...form, attendanceCount: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="field-label">Notes</label>
            <input className="field-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">{busy ? "Saving…" : "Add"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
