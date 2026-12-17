"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Trash2, FileText, ExternalLink, Loader2 } from "lucide-react";

export interface BookletEvent {
  eventId: number;
  eventName: string;
  eventDate: string | null;
  conferenceName: string | null;
  bookletUrl: string | null;
}

function fmtDate(d: string | null) {
  if (!d) return "Date not set";
  return new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}

export default function BookletManager({ events }: { events: BookletEvent[] }) {
  const router = useRouter();
  const [files, setFiles] = useState<Record<number, File | null>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function upload(eventId: number) {
    const file = files[eventId];
    setError(null);
    setMessage(null);
    if (!file) {
      setError("Choose a PDF file first.");
      return;
    }
    if (file.type !== "application/pdf") {
      setError("Only PDF files are allowed.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("The PDF must be 15 MB or smaller.");
      return;
    }

    setBusyId(eventId);
    const body = new FormData();
    body.append("file", file);
    try {
      const res = await fetch(`/api/events/${eventId}/booklet`, { method: "POST", body });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Upload failed. Please try again.");
        return;
      }
      setFiles((prev) => ({ ...prev, [eventId]: null }));
      setMessage("Booklet uploaded.");
      router.refresh();
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(eventId: number, eventName: string) {
    if (!confirm(`Remove the booklet for "${eventName}"?`)) return;
    setError(null);
    setMessage(null);
    setBusyId(eventId);
    try {
      const res = await fetch(`/api/events/${eventId}/booklet`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Could not remove the booklet.");
        return;
      }
      setMessage("Booklet removed.");
      router.refresh();
    } catch {
      setError("Could not remove the booklet. Check your connection.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          {message}
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Conference</th>
                <th className="px-4 py-3">Booklet</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((e) => {
                const busy = busyId === e.eventId;
                return (
                  <tr key={e.eventId} className="hover:bg-slate-50/60 align-top">
                    <td className="px-4 py-3 font-medium text-slate-800">{e.eventName}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{fmtDate(e.eventDate)}</td>
                    <td className="px-4 py-3 text-slate-600">{e.conferenceName ?? "District"}</td>
                    <td className="px-4 py-3">
                      {e.bookletUrl ? (
                        <a
                          href={e.bookletUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-brand-700 hover:underline"
                        >
                          <FileText size={14} /> Open PDF <ExternalLink size={12} />
                        </a>
                      ) : (
                        <span className="text-slate-400">No booklet</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          disabled={busy}
                          onChange={(ev) => {
                            const f = ev.target.files?.[0] ?? null;
                            setFiles((prev) => ({ ...prev, [e.eventId]: f }));
                            setError(null);
                            setMessage(null);
                          }}
                          aria-label={`Choose booklet PDF for ${e.eventName}`}
                          className="text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-slate-100 file:px-2.5 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200 disabled:opacity-60"
                        />
                        <button
                          type="button"
                          onClick={() => upload(e.eventId)}
                          disabled={busy || !files[e.eventId]}
                          className="btn-primary text-xs py-1.5 disabled:opacity-50"
                          title={e.bookletUrl ? "Replace booklet" : "Upload booklet"}
                        >
                          {busy ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                          {busy ? "Uploading…" : e.bookletUrl ? "Replace" : "Upload"}
                        </button>
                        {e.bookletUrl && (
                          <button
                            type="button"
                            onClick={() => remove(e.eventId, e.eventName)}
                            disabled={busy}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-slate-500 hover:text-red-600 disabled:opacity-50"
                            title="Remove booklet"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {events.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No events available. Create an event first, then upload its booklet here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
