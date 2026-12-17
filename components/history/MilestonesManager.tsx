"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface MilestoneRow {
  milestoneId: number;
  title: string;
  milestoneYear: number;
  descriptions: string | null;
  achievements: string | null;
}

const empty = { title: "", milestoneYear: "", descriptions: "", achievements: "" };

export default function MilestonesManager({ milestones }: { milestones: MilestoneRow[] }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MilestoneRow | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(m: MilestoneRow) {
    setEditing(m);
    setForm({
      title: m.title,
      milestoneYear: String(m.milestoneYear),
      descriptions: m.descriptions ?? "",
      achievements: m.achievements ?? "",
    });
    setError(null);
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      title: form.title,
      milestoneYear: parseInt(form.milestoneYear),
      descriptions: form.descriptions || null,
      achievements: form.achievements || null,
    };
    const res = await fetch(editing ? `/api/milestones/${editing.milestoneId}` : "/api/milestones", {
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

  async function remove(m: MilestoneRow) {
    if (!confirm(`Delete milestone "${m.title}"?`)) return;
    const res = await fetch(`/api/milestones/${m.milestoneId}`, { method: "DELETE" });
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
          <Plus size={16} /> Add Milestone
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Milestone</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {milestones.map((m) => (
                <tr key={m.milestoneId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center justify-center w-14 h-8 rounded-lg bg-brand-50 text-brand-700 font-bold text-sm">
                      {m.milestoneYear}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{m.title}</div>
                    {m.descriptions && <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">{m.descriptions}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="Edit">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => remove(m)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600" title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {milestones.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-400">No milestones recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Milestone" : "Add Milestone"} wide>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="field-label">Title *</label>
              <input className="field-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div>
              <label className="field-label">Year *</label>
              <input type="number" min={1900} max={2100} required className="field-input" value={form.milestoneYear} onChange={(e) => setForm({ ...form, milestoneYear: e.target.value })} />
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
