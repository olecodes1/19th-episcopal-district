"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface StoryRow {
  storyId: number;
  title: string;
  slug: string;
  storyYear: number | null;
  status: string;
  content: string | null;
  createdAt: string;
}

const empty = { title: "", slug: "", storyYear: "", status: "draft", content: "" };

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export default function StoriesManager({ stories }: { stories: StoryRow[] }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StoryRow | null>(null);
  const [form, setForm] = useState(empty);
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setSlugTouched(false);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(s: StoryRow) {
    setEditing(s);
    setForm({
      title: s.title,
      slug: s.slug,
      storyYear: s.storyYear != null ? String(s.storyYear) : "",
      status: s.status,
      content: s.content ?? "",
    });
    setSlugTouched(true);
    setError(null);
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      title: form.title,
      slug: form.slug || slugify(form.title),
      storyYear: form.storyYear ? parseInt(form.storyYear) : null,
      status: form.status,
      content: form.content || null,
    };
    const res = await fetch(editing ? `/api/stories/${editing.storyId}` : "/api/stories", {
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

  async function remove(s: StoryRow) {
    if (!confirm(`Delete story "${s.title}"? It can be restored from the Recycle Bin.`)) return;
    const res = await fetch(`/api/stories/${s.storyId}`, { method: "DELETE" });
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
          <Plus size={16} /> Add Story
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stories.map((s) => (
                <tr key={s.storyId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-800">{s.title}</td>
                  <td className="px-4 py-3 text-slate-500 font-mono text-xs">{s.slug}</td>
                  <td className="px-4 py-3 text-slate-600">{s.storyYear ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={s.status === "published" ? "badge-green" : "badge-gray"}>{s.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {s.status === "published" && (
                        <Link href={`/history/${s.slug}`} target="_blank" className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="View public page">
                          <ExternalLink size={15} />
                        </Link>
                      )}
                      <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand-700" title="Edit">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => remove(s)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600" title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {stories.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No stories yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Story" : "Add Story"} wide>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="field-label">Title *</label>
              <input
                className="field-input"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title) }));
                }}
                required
              />
            </div>
            <div>
              <label className="field-label">Slug</label>
              <input
                className="field-input font-mono"
                value={form.slug}
                onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: slugify(e.target.value) }); }}
                placeholder="auto-generated"
              />
            </div>
            <div>
              <label className="field-label">Year</label>
              <input type="number" className="field-input" value={form.storyYear} onChange={(e) => setForm({ ...form, storyYear: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Status</label>
              <select className="field-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="field-label">Content</label>
              <textarea className="field-input" rows={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Story text — shown on the public /history page when published." />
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
