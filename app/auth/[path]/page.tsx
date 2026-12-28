"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";

type FieldErrors = {
  email?: string;
  password?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Enter your email address.";
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      errors.email = "Enter a valid email address, for example name@example.com.";
    }
    if (!password) {
      errors.password = "Enter your password.";
    }
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);

    try {
      const { error: authError } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (authError) {
        const message = authError.message ?? "Invalid email or password.";
        setError(
          message.toLowerCase().includes("invalid email or password")
            ? "Invalid email or password. Check your details and try again."
            : message
        );
        return;
      }

      // Success — show feedback, then do a full navigation so cookies and the
      // server-side route guard see the new session.
      setNotice("Signed in. Redirecting to the dashboard…");
      window.location.assign("/admin");
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Something went wrong. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function clearFieldError(field: keyof FieldErrors) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (error) setError(null);
  }

  const inputClass = (hasError: boolean) =>
    `w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 transition disabled:bg-slate-50 disabled:text-slate-500 ${
      hasError
        ? "border-red-400 focus:ring-red-400/40"
        : "border-slate-300 focus:ring-brand-500/40 focus:border-brand-500"
    }`;

  return (
    <main className="min-h-screen bg-slate-50 flex">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-teal-700 text-white flex-col justify-between p-12">
        <div className="blob bg-white/10 w-80 h-80 -top-24 -right-24" />
        <div className="blob bg-gold-400/20 w-72 h-72 -bottom-28 -left-16" />
        <div className="relative">
          <h1 className="text-3xl font-extrabold tracking-tight">19th Episcopal District</h1>
          <p className="text-brand-200 text-sm font-medium tracking-[0.2em] uppercase mt-1">
            YPD Admin Portal
          </p>
        </div>
        <div className="relative">
          <p className="text-2xl font-bold leading-snug mb-3">
            Grow, Glow and Go for Christ.
          </p>
          <p className="text-brand-100 text-sm leading-relaxed max-w-sm">
            Officer access to the district portal - membership, events, reports
            and history for the Young People&apos;s &amp; Children&apos;s Division.
          </p>
        </div>
        <p className="relative text-xs text-brand-300">
          © {new Date().getFullYear()} 19th Episcopal District
        </p>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8 lg:hidden">
          <h1 className="text-2xl font-extrabold text-slate-900">19th Episcopal District</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium tracking-wide uppercase text-brand-700">
            YPD Admin Portal
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="card p-8 space-y-5 shadow-xl shadow-slate-900/5">
          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="bg-brand-50 border
              border-brand-200 text-brand-800 text-sm rounded-xl px-4 py-3"
            >
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="field-label">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              disabled={loading}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              className={inputClass(Boolean(fieldErrors.email))}
            />
            {fieldErrors.email && (
              <p id="email-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="field-label">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                disabled={loading}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "password-error" : undefined}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError("password");
                }}
                className={`${inputClass(Boolean(fieldErrors.password))} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                disabled={loading}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-slate-800 disabled:opacity-60"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="password-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3 text-base"
          >
            {loading && (
              <span
                aria-hidden="true"
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
            )}
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>
      </div>
      </div>
    </main>
  );
}
