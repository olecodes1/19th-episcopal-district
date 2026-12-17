"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Image as ImageIcon, Film, Music } from "lucide-react";
import Modal from "@/components/admin/Modal";

export interface MediaRow {
  mediaId: number;
  title: string;
  mediaType: string;
  category: string | null;
  tags: string | null;
  eventTag: string | null;
  personTag: string | null;
  mediaYear: number | null;
  description: string | null;
  filePath: string;
  uploadedAt: string;
}

interface Props {
  items: MediaRow[];
}

const TYPE_ICONS: Record<string, typeof ImageIcon> = { image: ImageIcon, video: Film, audio: Music };
const TYPE_COLORS: Record<string, string> = {
  image: "bg-sky-100 text-sky-700",
  video: "bg-violet-100 text-violet-700",
  audio: "bg-amber-100 text-amber-700",
};

const empty = {
  title: "", mediaType: "image", category: "", tags: "", eventTag: "", personTag: "",
  mediaYear: "", description: "", filePath: "",
};

export default function MediaManager({ items }: Props) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MediaRow | null>(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(m: MediaRow) {
    setEditing(m);
    setForm({
      title: m.title,
      mediaType: m.mediaType,
      category: m.category ?? "",
      tags: m.tags ?? "",
      eventTag: m.eventTag ?? "",
      personTag: m.personTag ?? "",
      mediaYear: m.mediaYear != null ? String(m.mediaYear) : "",
      description: m.description ?? "",
      filePath: m.filePath,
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
      mediaType: form.mediaType,
      category: form.category || null,
      tags: form.tags || null,
      eventTag: form.eventTag || null,
      personTag: form.personTag || null,
      mediaYear: form.mediaYear ? parseInt(form.mediaYear) : null,
      description: form.description || null,
      filePath: form.filePath,
    };
    const res = await fetch(editing ? `/api/media/${editing.mediaId}` : "/api/media", {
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

  async function remove(m: MediaRow) {
    if (!confirm(`Delete "${m.title}"? It can be restored from the Recycle Bin.`)) return;
    const res = await fetch(`/api/media/${m.mediaId}`, { method: "DELETE" });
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
          <Plus size={16} /> Add Media
        </button>
      </div>

      {items.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          <ImageIcon size={32} className="mx-auto mb-2 opacity-40" />
          <p className="font-medium">No media items yet</p>
          <p className="text-sm mt-1">Add photos, videos and audio from district events.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((m) => {
            const Icon = TYPE_ICONS[m.mediaType] ?? ImageIcon;
            return (
              <div key={m.mediaId} className="card overflow-hidden group">
                <div className="h-36 bg-gradient-to-br from-brand-50 to-slate-100 flex items-center justify-center relative">
                  <Icon size={36} className="text-brand-300" />
                  <span className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${TYPE_COLORS[m.mediaType] ?? "bg-slate-100 text-slate-600"}`}>
                    {m.mediaType}
                  </span>
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg bg-white/90 shadow text-slate-500 hover:text-brand-700" title="Edit">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => remove(m)} className="p-1.5 rounded-lg bg-white/90 shadow text-slate-500 hover:text-red-600" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-slate-800 text-sm truncate">{m.title}</h3>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {m.category && <span className="badge-gray">{m.category}</span>}
                    {m.mediaYear && <span className="badge-gray">{m.mediaYear}</span>}
                    {m.eventTag && <span className="badge-green">{m.eventTag}</span>}
                  </div>
                  {m.description && <p className="text-xs text-slate-500 mt-2 line-clamp-2">{m.description}</p>}
                  <p className="text-[11px] text-slate-400 mt-2 truncate" title={m.filePath}>{m.filePath}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Media" : "Add Media"} wide>
        <form onSubmit={save} className="space-y-4">
          {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="field-label">Title *</label>
              <input className="field-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div>
              <label className="field-label">Type *</label>
              <select className="field-input" value={form.mediaType} onChange={(e) => setForm({ ...form, mediaType: e.target.value })}>
                <option value="image">Image</option>
                <option value="video">Video</option>
                <option value="audio">Audio</option>
              </select>
            </div>
            <div>
              <label className="field-label">Year</label>
              <input type="number" className="field-input" value={form.mediaYear} onChange={(e) => setForm({ ...form, mediaYear: e.target.value })} placeholder="e.g. 2024" />
            </div>
            <div>
              <label className="field-label">Category</label>
              <input className="field-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Conference" />
            </div>
            <div>
              <label className="field-label">Tags</label>
              <input className="field-input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="comma separated" />
            </div>
            <div>
              <label className="field-label">Event Tag</label>
              <input className="field-input" value={form.eventTag} onChange={(e) => setForm({ ...form, eventTag: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Person Tag</label>
              <input className="field-input" value={form.personTag} onChange={(e) => setForm({ ...form, personTag: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="field-label">File Path *</label>
              <input className="field-input" value={form.filePath} onChange={(e) => setForm({ ...form, filePath: e.target.value })} required placeholder="/uploads/2024/conference.jpg or https://…" />
            </div>
            <div className="col-span-2">
              <label className="field-label">Description</label>
              <textarea className="field-input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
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
