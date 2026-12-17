"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Trash2, FileText, Image as ImageIcon, BookOpen, User } from "lucide-react";

export interface BinItem {
  deletedId: number;
  entityTable: string;
  entityLabel: string;
  entityId: number;
  title: string;
  deletedAt: string;
  sourcePath: string | null;
}

const ICONS: Record<string, typeof User> = {
  members: User,
  media_items: ImageIcon,
  story_pages: BookOpen,
};

export default function RecycleBinManager({ items }: { items: BinItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function restore(item: BinItem) {
    if (!confirm(`Restore "${item.title}"?`)) return;
    setBusyId(item.deletedId);
    const res = await fetch(`/api/recycle-bin/${item.deletedId}`, { method: "POST" });
    setBusyId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      alert(data?.error ?? "Restore failed");
      return;
    }
    router.refresh();
  }

  async function purge(item: BinItem) {
    if (!confirm(`Permanently delete "${item.title}"? This cannot be undone.`)) return;
    setBusyId(item.deletedId);
    const res = await fetch(`/api/recycle-bin/${item.deletedId}`, { method: "DELETE" });
    setBusyId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      alert(data?.error ?? "Delete failed");
      return;
    }
    router.refresh();
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Deleted</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => {
              const Icon = ICONS[item.entityTable] ?? FileText;
              return (
                <tr key={item.deletedId} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Icon size={15} className="text-slate-400 shrink-0" />
                      <span className="font-medium text-slate-800">{item.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className="badge-gray">{item.entityLabel}</span></td>
                  <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                    {new Date(item.deletedAt).toLocaleString("en-ZA", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => restore(item)}
                        disabled={busyId === item.deletedId}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 disabled:opacity-50"
                      >
                        <RotateCcw size={13} /> Restore
                      </button>
                      <button
                        onClick={() => purge(item)}
                        disabled={busyId === item.deletedId}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400">Recycle bin is empty.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
