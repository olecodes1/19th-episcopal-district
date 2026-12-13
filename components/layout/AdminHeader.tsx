"use client";

import { authClient } from "@/lib/auth/client";
import { useRouter } from "next/navigation";
import { LogOut, Key } from "lucide-react";

interface AdminHeaderProps {
  username: string;
  role: string;
}

export default function AdminHeader({ username, role }: AdminHeaderProps) {
  const router = useRouter();

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/auth/sign-in");
    router.refresh();
  }

  return (
    <header className="bg-green-700 text-white px-6 py-3 flex items-center justify-between shadow shrink-0">
      <div className="text-sm font-medium text-green-100">
        19th Episcopal District — YPCD Admin
      </div>

      <div className="flex items-center gap-3">
        <span className="text-green-200 text-sm hidden sm:block">
          {username}
          <span className="ml-1.5 text-xs text-green-300 capitalize">
            ({role.replace("_", " ")})
          </span>
        </span>

        <a
          href="/admin/change-password"
          className="inline-flex items-center gap-1.5 text-xs text-green-200 hover:text-white border border-green-500 px-2.5 py-1 rounded transition-colors"
        >
          <Key size={12} /> Change Password
        </a>

        <button
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 text-xs bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded transition-colors"
        >
          <LogOut size={12} /> Logout
        </button>
      </div>
    </header>
  );
}
