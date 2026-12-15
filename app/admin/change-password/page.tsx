"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { useRouter } from "next/navigation";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (form.newPassword !== form.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (form.newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
          confirmPassword: form.confirmPassword,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? "Failed to change password.");
        return;
      }
    } catch {
      setError("Network error. Please try again.");
      return;
    } finally {
      setSaving(false);
    }

    setSuccess(true);
    // Sign out via BetterAuth so a fresh session is issued with the new credentials.
    setTimeout(async () => {
      try {
        await authClient.signOut();
      } finally {
        router.push("/auth/sign-in");
      }
    }, 2000);
  }

  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Change Password</h1>

      {success ? (
        <div className="card p-6 text-center text-green-700">
          <p className="font-medium">Password changed successfully.</p>
          <p className="text-sm text-gray-500 mt-1">Signing you out…</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3">
              {error}
            </div>
          )}

          <div>
            <label className="field-label">Current Password</label>
            <input
              type="password"
              className="field-input"
              value={form.currentPassword}
              onChange={(e) => setForm((p) => ({ ...p, currentPassword: e.target.value }))}
              required
            />
          </div>

          <div>
            <label className="field-label">New Password</label>
            <input
              type="password"
              className="field-input"
              value={form.newPassword}
              onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
              required
              minLength={8}
            />
          </div>

          <div>
            <label className="field-label">Confirm New Password</label>
            <input
              type="password"
              className="field-input"
              value={form.confirmPassword}
              onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              required
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Saving…" : "Change Password"}
          </button>
        </form>
      )}
    </div>
  );
}
