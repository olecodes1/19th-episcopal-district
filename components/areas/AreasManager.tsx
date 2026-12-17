"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface AreaRow {
  areaId: number;
  areaName: string | null;
  areaPresidentName: string | null;
  areaDirectorName: string | null;
  conferenceId: number | null;
  conference: { conferenceName: string } | null;
  _count: { members: number; churches: number };
}

interface Props {
  areas: AreaRow[];
  conferences: { conferenceId: number; conferenceName: string }[];
  canChooseConference: boolean;
  userConferenceId: number | null;
}

const empty = { areaName: "", conferenceId: "", areaPresidentName: "", areaDirectorName: "" };

export default function AreasManager({ areas, conferences, canChooseConference, userConferenceId }: Props) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AreaRow | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canMutate = (a: AreaRow) =>
    canChooseConference || a.conferenceId === userConferenceId;

  function openCreate() {
    setEditing(null);
    setForm({ ...empty, conferenceId: canChooseConference ? "" : String(userConferenceId ?? "") });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(a: AreaRow) {
    setEditing(a);
    setForm({
      areaName: a.areaName ?? "",
      conferenceId: a.conferenceId != null ? String(a.conferenceId) : "",
      areaPresidentName: a.areaPresidentName ?? "",
      areaDirectorName: a.areaDirectorName ?? "",
    });
    setError(null);
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      areaName: form.areaName,
      conferenceId: form.conferenceId ? parseInt(form.conferenceId) : null,
      areaPresidentName: form.areaPresidentName || null,
      areaDirectorName: form.areaDirectorName || null,
    };
    const res = await fetch(editing ? `/api/areas/${editing.areaId}` : "/api/areas", {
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

  async function remove(a: AreaRow) {
    if (a._count.members + a._count.churches > 0) {
      alert(`Cannot delete "${a.areaName}" — it still has members or churches assigned.`);
      return;
    }
    if (!confirm(`Delete area "${a.areaName}"?`)) return;
    const res = await fetch(`/api/areas/${a.areaId}`, { method: "DELETE" });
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
          <Plus size={16} /> Add Area
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Conference</th>
                <th className="px-4 py-3">President</th>
                <th className="px-4 py-3">Director</th>
                <th className="px-4 py-3 text-right">Members</th>
                <th className="px-4 py-3 text-right">Churches</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {areas.map((a) => (
                <tr key={a.areaId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-800">{a.areaName ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{a.conference?.conferenceName ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{a.areaPresidentName ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{a.areaDirectorName ?? "—"}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{a._count.members}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{a._count.churches}</td>
                  <td className="px-4 py-3">
                    {canMutate(a) && (
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="Edit">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(a)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {areas.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No areas found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Area" : "Add Area"}>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div>
            <label className="field-label">Area Name *</label>
            <input className="field-input" value={form.areaName} onChange={(e) => setForm({ ...form, areaName: e.target.value })} required placeholder="e.g. Area 1" />
          </div>
          {canChooseConference && (
            <div>
              <label className="field-label">Conference</label>
              <select className="field-input" value={form.conferenceId} onChange={(e) => setForm({ ...form, conferenceId: e.target.value })}>
                <option value="">— None —</option>
                {conferences.map((c) => (
                  <option key={c.conferenceId} value={c.conferenceId}>{c.conferenceName}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="field-label">Area President</label>
            <input className="field-input" value={form.areaPresidentName} onChange={(e) => setForm({ ...form, areaPresidentName: e.target.value })} />
          </div>
          <div>
            <label className="field-label">Area Director</label>
            <input className="field-input" value={form.areaDirectorName} onChange={(e) => setForm({ ...form, areaDirectorName: e.target.value })} />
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
