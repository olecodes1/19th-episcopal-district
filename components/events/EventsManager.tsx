"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface EventRow {
  eventId: number;
  eventName: string;
  eventDate: string | null;
  location: string | null;
  description: string | null;
  attendanceCount: number;
  conferenceId: number | null;
  conference: { conferenceName: string } | null;
  _count: { breakdowns: number };
}

interface Props {
  events: EventRow[];
  conferences: { conferenceId: number; conferenceName: string }[];
  canChooseConference: boolean;
  userConferenceId: number | null;
  isSuperadmin: boolean;
}

const empty = { eventName: "", conferenceId: "", eventDate: "", location: "", attendanceCount: "0", description: "" };

interface EventForm {
  eventName: string;
  conferenceId: string;
  eventDate: string;
  location: string;
  attendanceCount: string;
  description: string;
}

function fmtDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}

export default function EventsManager({ events, conferences, canChooseConference, userConferenceId, isSuperadmin }: Props) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [form, setForm] = useState<EventForm>(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canMutate = (e: EventRow) =>
    canChooseConference || e.conferenceId === userConferenceId || e.conferenceId == null;

  function openCreate() {
    setEditing(null);
    setForm({ ...empty, conferenceId: canChooseConference ? "" : String(userConferenceId ?? "") });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(e: EventRow) {
    setEditing(e);
    setForm({
      eventName: e.eventName,
      conferenceId: e.conferenceId != null ? String(e.conferenceId) : "",
      eventDate: e.eventDate ? e.eventDate.slice(0, 10) : "",
      location: e.location ?? "",
      attendanceCount: String(e.attendanceCount),
      description: e.description ?? "",
    });
    setError(null);
    setModalOpen(true);
  }

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      eventName: form.eventName,
      conferenceId: form.conferenceId ? parseInt(form.conferenceId) : null,
      eventDate: form.eventDate || null,
      location: form.location || null,
      attendanceCount: parseInt(form.attendanceCount) || 0,
      description: form.description || null,
    };
    const res = await fetch(editing ? `/api/events/${editing.eventId}` : "/api/events", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Save failed");
      return;
    }
    setModalOpen(false);
    router.refresh();
  }

  async function remove(e: EventRow) {
    if (!confirm(`Delete event "${e.eventName}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/events/${e.eventId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      alert(data?.error ?? "Delete failed");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <div className="mb-4">
        <button onClick={openCreate} className="btn-primary">
          <Plus size={16} /> Add Event
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Conference</th>
                <th className="px-4 py-3 text-right">Attendance</th>
                <th className="px-4 py-3 text-right">Breakdown</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((e) => (
                <tr key={e.eventId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-800">{e.eventName}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{fmtDate(e.eventDate)}</td>
                  <td className="px-4 py-3 text-slate-600">{e.location ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{e.conference?.conferenceName ?? "District"}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-700">{e.attendanceCount}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{e._count.breakdowns}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/events/${e.eventId}`} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="View breakdown">
                        <Eye size={15} />
                      </Link>
                      {canMutate(e) && (
                        <>
                          <button onClick={() => openEdit(e)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="Edit">
                            <Pencil size={15} />
                          </button>
                          {isSuperadmin && (
                            <button onClick={() => remove(e)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600" title="Delete">
                              <Trash2 size={15} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No events found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Event" : "Add Event"} wide>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div>
            <label className="field-label">Event Name *</label>
            <input className="field-input" value={form.eventName} onChange={(e) => setForm({ ...form, eventName: e.target.value })} required placeholder="e.g. Annual Conference" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            {canChooseConference ? (
              <div>
                <label className="field-label">Conference</label>
                <select className="field-input" value={form.conferenceId} onChange={(e) => setForm({ ...form, conferenceId: e.target.value })}>
                  <option value="">— District wide —</option>
                  {conferences.map((c) => (
                    <option key={c.conferenceId} value={c.conferenceId}>{c.conferenceName}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="field-label">Conference</label>
                <input className="field-input bg-slate-50" value={conferences.find((c) => c.conferenceId === userConferenceId)?.conferenceName ?? ""} disabled />
              </div>
            )}
            <div>
              <label className="field-label">Date</label>
              <input type="date" className="field-input" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="field-label">Location</label>
              <input className="field-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Attendance Count</label>
              <input type="number" min={0} className="field-input" value={form.attendanceCount} onChange={(e) => setForm({ ...form, attendanceCount: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="field-label">Description</label>
            <textarea
              className="field-input"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short details about the event (optional)"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
