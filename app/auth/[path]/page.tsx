"use client";

import { useState, use } from "react";
import { authClient } from "@/lib/auth/client";
import { useRouter } from "next/navigation";

type Mode = "sign-in" | "sign-up";

export default function AuthPage({ params }: { params: Promise<{ path: string }> }) {
  const { path } = use(params);
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(path === "sign-up" ? "sign-up" : "sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "sign-up") {
        const { error: authError } = await authClient.signUp.email({
          email,
          password,
          name,
        });
        if (authError) {
          setError(authError.message ?? "Sign up failed.");
          return;
        }
        // After sign-up, switch to sign-in so they log in with their new account
        setMode("sign-in");
        setPassword("");
        return;
      }

      // sign-in
      const { error: authError } = await authClient.signIn.email({
        email,
        password,
      });
      if (authError) {
        setError(authError.message ?? "Invalid email or password.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-green-700 flex items-center justify-center px-4">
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
            onClick={() => { setMode("sign-in"); setError(null); }}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              mode === "sign-in"
                ? "bg-green-700 text-white"
                : "bg-white text-gray-500 hover:bg-gray-50"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode("sign-up"); setError(null); }}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              mode === "sign-up"
                ? "bg-green-700 text-white"
                : "bg-white text-gray-500 hover:bg-gray-50"
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3">
              {error}
            </div>
          )}

          {mode === "sign-up" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 hover:bg-green-800 text-white font-medium text-sm py-2.5 rounded-lg transition-colors disabled:opacity-60"
          >
            {loading
              ? mode === "sign-up" ? "Creating account…" : "Signing in…"
              : mode === "sign-up" ? "Create Account" : "Sign In"}
          </button>
        </form>
      </div>
    </main>
  );
}
