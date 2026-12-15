"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, KeyRound, Trash2, Save } from "lucide-react";

interface Conference {
  conferenceId: number;
  conferenceName: string;
}

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  authRole: string | null;
  banned: boolean | null;
  createdAt: string;
  appRole: string | null;
  conferenceId: number | null;
  conferenceName: string | null;
}

interface Props {
  users: AdminUser[];
  conferences: Conference[];
  currentUserId: string;
}

type AppRole = "superadmin" | "conference_admin";

export default function UsersManager({ users, conferences, currentUserId }: Props) {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "conference_admin" as AppRole,
    conferenceId: "",
  });

  // Per-row draft state: userId -> { role, conferenceId, name }
  const [drafts, setDrafts] = useState<Record<string, { role: AppRole; conferenceId: string; name: string }>>({});

  function draftFor(u: AdminUser) {
    return drafts[u.id] ?? {
      role: (u.appRole as AppRole) ?? "conference_admin",
      conferenceId: u.conferenceId != null ? String(u.conferenceId) : "",
      name: u.name ?? "",
    };
  }

  function setDraft(id: string, patch: Partial<ReturnType<typeof draftFor>>) {
    setDrafts((d) => ({ ...d, [id]: { ...draftFor(users.find((u) => u.id === id)!), ...d[id], ...patch } }));
  }

  function isDirty(u: AdminUser) {
    const d = draftFor(u);
    return (
      d.role !== ((u.appRole as AppRole) ?? "conference_admin") ||
      d.conferenceId !== (u.conferenceId != null ? String(u.conferenceId) : "") ||
      d.name.trim() !== (u.name ?? "")
    );
  }

  async function api(url: string, method: string, body?: unknown) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message ?? "Request failed");
    return data;
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await api("/api/users", "POST", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        conferenceId: form.role === "conference_admin" && form.conferenceId ? parseInt(form.conferenceId) : null,
      });
      setNotice(`Account created for ${form.email}. Share the password with them securely.`);
      setForm({ name: "", email: "", password: "", role: "conference_admin", conferenceId: "" });
      setShowCreate(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create user.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(u: AdminUser) {
    setError(null);
    setNotice(null);
    const d = draftFor(u);
    setBusy(true);
    try {
      const body: Record<string, unknown> = {};
      if (d.name.trim() !== (u.name ?? "")) body.name = d.name.trim();
      if (d.role !== u.appRole) body.role = d.role;
      const confNum = d.conferenceId ? parseInt(d.conferenceId) : null;
      if (String(u.conferenceId ?? "") !== d.conferenceId) body.conferenceId = confNum;
      await api(`/api/users/${u.id}`, "PATCH", body);
      setNotice(`Updated ${u.email}.`);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[u.id];
        return next;
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update user.");
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(u: AdminUser) {
    const password = window.prompt(`New password for ${u.email} (min 8 characters):`);
    if (!password) return;
    setError(null);
    setBusy(true);
    try {
      await api(`/api/users/${u.id}`, "PATCH", { password });
      setNotice(`Password updated for ${u.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(u: AdminUser) {
    if (!window.confirm(`Delete ${u.email}? This cannot be undone.`)) return;
    setError(null);
    setBusy(true);
    try {
      await api(`/api/users/${u.id}`, "DELETE");
      setNotice(`Deleted ${u.email}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete user.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "field-input text-sm";

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3">{error}</div>
      )}
      {notice && (
        <div className="bg-green-50 border border-green-200 text-green-800 text-sm rounded-md px-4 py-3">{notice}</div>
      )}

      <div className="flex justify-end">
        <button onClick={() => setShowCreate((v) => !v)} className="btn-primary text-sm">
          <UserPlus size={14} /> {showCreate ? "Cancel" : "Add User"}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="card p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="field-label">Full Name *</label>
              <input className={inputClass} required minLength={2} value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">Email *</label>
              <input type="email" className={inputClass} required value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">Temporary Password *</label>
              <input type="text" className={inputClass} required minLength={8} value={form.password}
                placeholder="Min 8 characters — share securely"
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">Role *</label>
              <select className={inputClass} value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as AppRole, conferenceId: "" }))}>
                <option value="conference_admin">Conference Admin</option>
                <option value="superadmin">Superadmin</option>
              </select>
            </div>
            {form.role === "conference_admin" && (
              <div className="md:col-span-2">
                <label className="field-label">Conference *</label>
                <select className={inputClass} required value={form.conferenceId}
                  onChange={(e) => setForm((f) => ({ ...f, conferenceId: e.target.value }))}>
                  <option value="">Select conference…</option>
                  {conferences.map((c) => (
                    <option key={c.conferenceId} value={c.conferenceId}>{c.conferenceName}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <button type="submit" disabled={busy} className="btn-primary text-sm">
            {busy ? "Creating…" : "Create Account"}
          </button>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Conference</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const d = draftFor(u);
              const isSelf = u.id === currentUserId;
              const pending = !u.appRole;
              return (
                <tr key={u.id} className="border-b border-gray-100 last:border-0 align-top">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">{u.name || "—"}</div>
                    <div className="text-xs text-gray-500">{u.email}</div>
                    {isSelf && <div className="text-xs text-green-600">(you)</div>}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      className={inputClass}
                      value={d.role}
                      disabled={isSelf}
                      onChange={(e) => setDraft(u.id, { role: e.target.value as AppRole })}
                    >
                      <option value="conference_admin">Conference Admin</option>
                      <option value="superadmin">Superadmin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      className={inputClass}
                      value={d.conferenceId}
                      disabled={isSelf || d.role === "superadmin"}
                      onChange={(e) => setDraft(u.id, { conferenceId: e.target.value })}
                    >
                      <option value="">—</option>
                      {conferences.map((c) => (
                        <option key={c.conferenceId} value={c.conferenceId}>{c.conferenceName}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    {u.banned ? (
                      <span className="badge-red">Banned</span>
                    ) : pending ? (
                      <span className="badge-yellow">Pending</span>
                    ) : (
                      <span className="badge-green">Active</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleSave(u)}
                        disabled={busy || !isDirty(u)}
                        title="Save changes"
                        className="p-1.5 rounded text-gray-500 hover:text-green-700 hover:bg-green-50 disabled:opacity-40"
                      >
                        <Save size={15} />
                      </button>
                      <button
                        onClick={() => handleResetPassword(u)}
                        disabled={busy}
                        title="Reset password"
                        className="p-1.5 rounded text-gray-500 hover:text-blue-700 hover:bg-blue-50 disabled:opacity-40"
                      >
                        <KeyRound size={15} />
                      </button>
                      {!isSelf && (
                        <button
                          onClick={() => handleDelete(u)}
                          disabled={busy}
                          title="Delete user"
                          className="p-1.5 rounded text-gray-500 hover:text-red-700 hover:bg-red-50 disabled:opacity-40"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
