"use client";

import { useState, use, useEffect } from "react";
import { authClient } from "@/lib/auth/client";

type Mode = "sign-in" | "sign-up";

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ params }: { params: Promise<{ path: string }> }) {
  const { path } = use(params);
  const [mode, setMode] = useState<Mode>(path === "sign-up" ? "sign-up" : "sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Keep the URL in step with the selected tab so refresh and back keep mode.
  useEffect(() => {
    const target = mode === "sign-up" ? "/auth/sign-up" : "/auth/sign-in";
    if (typeof window !== "undefined" && window.location.pathname !== target) {
      window.history.replaceState(null, "", target);
    }
  }, [mode]);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setFieldErrors({});
    setNotice(null);
    if (next === "sign-in") setShowPassword(false);
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (mode === "sign-up" && trimmedName.length < 2) {
      errors.name = "Enter your full name (at least 2 characters).";
    }
    if (!trimmedEmail) {
      errors.email = "Enter your email address.";
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      errors.email = "Enter a valid email address, for example name@example.com.";
    }
    if (!password) {
      errors.password = "Enter your password.";
    } else if (mode === "sign-up" && password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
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
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    try {
      if (mode === "sign-up") {
        const { error: authError } = await authClient.signUp.email({
          email: trimmedEmail,
          password,
          name: trimmedName,
        });
        if (authError) {
          setError(authError.message ?? "Could not create the account. Please try again.");
          return;
        }
        // Switch to sign-in so the user signs in with the new account.
        setMode("sign-in");
        setPassword("");
        setShowPassword(false);
        setNotice("Account created. Sign in with your email and password.");
        return;
      }

      // sign-in
      const { error: authError } = await authClient.signIn.email({
        email: trimmedEmail,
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
      // Full navigation guarantees the new session cookie reaches the server
      // and the route guard for /admin.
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
    `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-50 disabled:text-gray-500 ${
      hasError ? "border-red-400 focus:ring-red-400" : "border-gray-300"
    }`;

  return (
    <main className="min-h-screen bg-green-700 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-lg p-8">
        {/* Branding */}
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-gray-800">19th Episcopal District</h1>
          <p className="text-sm text-gray-500 mt-1">YPCD Admin Portal</p>
        </div>

        {/* Mode tabs */}
        <div className="flex rounded-lg border border-gray-200 mb-6 overflow-hidden">
          <button
            type="button"
            onClick={() => switchMode("sign-in")}
            disabled={loading}
            className={`flex-1 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
              mode === "sign-in"
                ? "bg-green-700 text-white"
                : "bg-white text-gray-500 hover:bg-gray-50"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode("sign-up")}
            disabled={loading}
            className={`flex-1 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
              mode === "sign-up"
                ? "bg-green-700 text-white"
                : "bg-white text-gray-500 hover:bg-gray-50"
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="bg-green-50 border border-green-200 text-green-800 text-sm rounded-md px-4 py-3"
            >
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3"
            >
              {error}
            </div>
          )}

          {mode === "sign-up" && (
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                disabled={loading}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError("name");
                }}
                className={inputClass(Boolean(fieldErrors.name))}
              />
              {fieldErrors.name && (
                <p id="name-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.name}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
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
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                disabled={loading}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password
                    ? "password-error"
                    : mode === "sign-up"
                    ? "password-hint"
                    : undefined
                }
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
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500 hover:text-gray-700 disabled:opacity-60"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {fieldErrors.password ? (
              <p id="password-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.password}
              </p>
            ) : mode === "sign-up" ? (
              <p id="password-hint" className="mt-1 text-xs text-gray-500">
                Use at least 8 characters.
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 hover:bg-green-800 text-white font-medium text-sm py-2.5 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading && (
              <span
                aria-hidden="true"
                className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
            )}
            {loading
              ? mode === "sign-up"
                ? "Creating account…"
                : "Signing in…"
              : mode === "sign-up"
              ? "Create Account"
              : "Sign In"}
          </button>
        </form>
      </div>
    </main>
  );
}
