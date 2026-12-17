"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface ChurchRow {
  churchId: number;
  localChurchName: string;
  localChurchPresidentName: string | null;
  localChurchDirectorName: string | null;
  status: string;
  conferenceId: number | null;
  areaId: number | null;
  conference: { conferenceName: string } | null;
  area: { areaName: string | null } | null;
  _count: { members: number };
}

interface Props {
  churches: ChurchRow[];
  conferences: { conferenceId: number; conferenceName: string }[];
  areas: { areaId: number; areaName: string | null; conferenceId: number | null }[];
  canChooseConference: boolean;
  userConferenceId: number | null;
}

const empty = {
  localChurchName: "", conferenceId: "", areaId: "",
  localChurchPresidentName: "", localChurchDirectorName: "", status: "active",
};

export default function ChurchesManager({ churches, conferences, areas, canChooseConference, userConferenceId }: Props) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ChurchRow | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canMutate = (c: ChurchRow) =>
    canChooseConference || c.conferenceId === userConferenceId;

  const availableAreas = areas.filter((a) =>
    canChooseConference ? true : a.conferenceId === userConferenceId
  );

  function openCreate() {
    setEditing(null);
    setForm({
      ...empty,
      conferenceId: canChooseConference ? "" : String(userConferenceId ?? ""),
    });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(c: ChurchRow) {
    setEditing(c);
    setForm({
      localChurchName: c.localChurchName,
      conferenceId: c.conferenceId != null ? String(c.conferenceId) : "",
      areaId: c.areaId != null ? String(c.areaId) : "",
      localChurchPresidentName: c.localChurchPresidentName ?? "",
      localChurchDirectorName: c.localChurchDirectorName ?? "",
      status: c.status,
    });
    setError(null);
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      localChurchName: form.localChurchName,
      conferenceId: form.conferenceId ? parseInt(form.conferenceId) : null,
      areaId: form.areaId ? parseInt(form.areaId) : null,
      localChurchPresidentName: form.localChurchPresidentName || null,
      localChurchDirectorName: form.localChurchDirectorName || null,
      status: form.status,
    };
    const res = await fetch(editing ? `/api/churches/${editing.churchId}` : "/api/churches", {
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

  async function remove(c: ChurchRow) {
    if (c._count.members > 0) {
      alert(`Cannot delete "${c.localChurchName}" — it still has ${c._count.members} member(s) assigned.`);
      return;
    }
    if (!confirm(`Delete church "${c.localChurchName}"?`)) return;
    const res = await fetch(`/api/churches/${c.churchId}`, { method: "DELETE" });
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
          <Plus size={16} /> Add Church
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
                <th className="px-4 py-3">President</th>
                <th className="px-4 py-3">Director</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Members</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {churches.map((c) => (
                <tr key={c.churchId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-800">{c.localChurchName}</td>
                  <td className="px-4 py-3 text-slate-600">{c.conference?.conferenceName ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{c.area?.areaName ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{c.localChurchPresidentName ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{c.localChurchDirectorName ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={c.status === "active" ? "badge-green" : "badge-gray"}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{c._count.members}</td>
                  <td className="px-4 py-3">
                    {canMutate(c) && (
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="Edit">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(c)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {churches.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">No churches found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Church" : "Add Church"} wide>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div>
            <label className="field-label">Church Name *</label>
            <input className="field-input" value={form.localChurchName} onChange={(e) => setForm({ ...form, localChurchName: e.target.value })} required placeholder="e.g. St. Mark's Episcopal Church" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            {canChooseConference ? (
              <div>
                <label className="field-label">Conference</label>
                <select className="field-input" value={form.conferenceId} onChange={(e) => setForm({ ...form, conferenceId: e.target.value, areaId: "" })}>
                  <option value="">— None —</option>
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
              <label className="field-label">Area</label>
              <select className="field-input" value={form.areaId} onChange={(e) => setForm({ ...form, areaId: e.target.value })}>
                <option value="">— None —</option>
                {availableAreas.map((a) => (
                  <option key={a.areaId} value={a.areaId}>{a.areaName ?? `Area ${a.areaId}`}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="field-label">Church President</label>
              <input className="field-input" value={form.localChurchPresidentName} onChange={(e) => setForm({ ...form, localChurchPresidentName: e.target.value })} />
            </div>
            <div>
              <label className="field-label">YPCD Director</label>
              <input className="field-input" value={form.localChurchDirectorName} onChange={(e) => setForm({ ...form, localChurchDirectorName: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="field-label">Status</label>
            <select className="field-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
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
