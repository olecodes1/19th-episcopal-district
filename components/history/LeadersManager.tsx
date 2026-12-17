"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface LeaderRow {
  leaderId: number;
  roleType: string;
  fullName: string;
  conferenceName: string | null;
  startYear: number | null;
  endYear: number | null;
  descriptions: string | null;
  achievements: string | null;
}

const ROLES = ["Bishop", "Director", "President", "Mother Director", "Other"];
const empty = { roleType: "President", fullName: "", conferenceName: "", startYear: "", endYear: "", descriptions: "", achievements: "" };

export default function LeadersManager({ leaders }: { leaders: LeaderRow[] }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LeaderRow | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(l: LeaderRow) {
    setEditing(l);
    setForm({
      roleType: l.roleType,
      fullName: l.fullName,
      conferenceName: l.conferenceName ?? "",
      startYear: l.startYear != null ? String(l.startYear) : "",
      endYear: l.endYear != null ? String(l.endYear) : "",
      descriptions: l.descriptions ?? "",
      achievements: l.achievements ?? "",
    });
    setError(null);
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      roleType: form.roleType,
      fullName: form.fullName,
      conferenceName: form.conferenceName || null,
      startYear: form.startYear ? parseInt(form.startYear) : null,
      endYear: form.endYear ? parseInt(form.endYear) : null,
      descriptions: form.descriptions || null,
      achievements: form.achievements || null,
    };
    const res = await fetch(editing ? `/api/leaders/${editing.leaderId}` : "/api/leaders", {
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

  async function remove(l: LeaderRow) {
    if (!confirm(`Delete ${l.fullName}?`)) return;
    const res = await fetch(`/api/leaders/${l.leaderId}`, { method: "DELETE" });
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
          <Plus size={16} /> Add Leader
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Conference</th>
                <th className="px-4 py-3">Years</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaders.map((l) => (
                <tr key={l.leaderId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-800">{l.fullName}</td>
                  <td className="px-4 py-3"><span className="badge-green">{l.roleType}</span></td>
                  <td className="px-4 py-3 text-slate-600">{l.conferenceName ?? "District"}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {l.startYear ?? "?"} – {l.endYear ?? "?"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(l)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="Edit">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => remove(l)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600" title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {leaders.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No leaders recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Leader" : "Add Leader"} wide>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="field-label">Full Name *</label>
              <input className="field-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            </div>
            <div>
              <label className="field-label">Role *</label>
              <select className="field-input" value={form.roleType} onChange={(e) => setForm({ ...form, roleType: e.target.value })}>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">Conference</label>
              <input className="field-input" value={form.conferenceName} onChange={(e) => setForm({ ...form, conferenceName: e.target.value })} placeholder="e.g. East Conference" />
            </div>
            <div>
              <label className="field-label">Start Year</label>
              <input type="number" className="field-input" value={form.startYear} onChange={(e) => setForm({ ...form, startYear: e.target.value })} />
            </div>
            <div>
              <label className="field-label">End Year</label>
              <input type="number" className="field-input" value={form.endYear} onChange={(e) => setForm({ ...form, endYear: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="field-label">Description</label>
              <textarea className="field-input" rows={3} value={form.descriptions} onChange={(e) => setForm({ ...form, descriptions: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="field-label">Achievements</label>
              <textarea className="field-input" rows={3} value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} />
            </div>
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
