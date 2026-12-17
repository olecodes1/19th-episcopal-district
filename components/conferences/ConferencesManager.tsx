"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface ConferenceRow {
  conferenceId: number;
  conferenceName: string;
  conferencePresident: string | null;
  conferenceDirector: string | null;
  _count: { members: number; churches: number; areas: number; events: number };
}

interface Props {
  conferences: ConferenceRow[];
  isSuperadmin: boolean;
}

const empty = { conferenceName: "", conferencePresident: "", conferenceDirector: "" };

export default function ConferencesManager({ conferences, isSuperadmin }: Props) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ConferenceRow | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(c: ConferenceRow) {
    setEditing(c);
    setForm({
      conferenceName: c.conferenceName,
      conferencePresident: c.conferencePresident ?? "",
      conferenceDirector: c.conferenceDirector ?? "",
    });
    setError(null);
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      conferenceName: form.conferenceName,
      conferencePresident: form.conferencePresident || null,
      conferenceDirector: form.conferenceDirector || null,
    };
    const res = await fetch(editing ? `/api/conferences/${editing.conferenceId}` : "/api/conferences", {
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

  async function remove(c: ConferenceRow) {
    const total = c._count.members + c._count.churches + c._count.areas + c._count.events;
    if (total > 0) {
      alert(`Cannot delete "${c.conferenceName}" — it still has ${total} related records.`);
      return;
    }
    if (!confirm(`Delete conference "${c.conferenceName}"?`)) return;
    const res = await fetch(`/api/conferences/${c.conferenceId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      alert(data?.error ?? "Delete failed");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      {isSuperadmin && (
        <div className="mb-4">
          <button onClick={openCreate} className="btn-primary">
            <Plus size={16} /> Add Conference
          </button>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Conference</th>
                <th className="px-4 py-3">President</th>
                <th className="px-4 py-3">Director</th>
                <th className="px-4 py-3 text-right">Members</th>
                <th className="px-4 py-3 text-right">Churches</th>
                <th className="px-4 py-3 text-right">Areas</th>
                <th className="px-4 py-3 text-right">Events</th>
                {isSuperadmin && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {conferences.map((c) => (
                <tr key={c.conferenceId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-800">{c.conferenceName}</td>
                  <td className="px-4 py-3 text-slate-600">{c.conferencePresident ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{c.conferenceDirector ?? "—"}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{c._count.members}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{c._count.churches}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{c._count.areas}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{c._count.events}</td>
                  {isSuperadmin && (
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="Edit">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(c)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {conferences.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">No conferences found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Conference" : "Add Conference"}>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div>
            <label className="field-label">Conference Name *</label>
            <input className="field-input" value={form.conferenceName} onChange={(e) => setForm({ ...form, conferenceName: e.target.value })} required placeholder="e.g. East Conference" />
          </div>
          <div>
            <label className="field-label">Conference President</label>
            <input className="field-input" value={form.conferencePresident} onChange={(e) => setForm({ ...form, conferencePresident: e.target.value })} />
          </div>
          <div>
            <label className="field-label">Conference Director</label>
            <input className="field-input" value={form.conferenceDirector} onChange={(e) => setForm({ ...form, conferenceDirector: e.target.value })} />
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
