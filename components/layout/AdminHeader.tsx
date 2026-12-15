"use client";

import { authClient } from "@/lib/auth/client";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Key, ArrowLeft } from "lucide-react";

interface AdminHeaderProps {
  username: string;
  role: string;
}

const titles: [string, string][] = [
  ["/admin/members/new", "Add Member"],
  ["/admin/members", "Members"],
  ["/admin/users", "Users"],
  ["/admin/conferences", "Conferences"],
  ["/admin/areas", "Areas"],
  ["/admin/churches", "Churches"],
  ["/admin/events", "Events"],
  ["/admin/media", "Media & History"],
  ["/admin/history", "History"],
  ["/admin/reports", "Reports"],
  ["/admin/recycle-bin", "Recycle Bin"],
  ["/admin/change-password", "Change Password"],
];

export default function AdminHeader({ username, role }: AdminHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const title =
    pathname === "/admin"
      ? "Dashboard"
      : titles.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? "Admin";

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/auth/sign-in");
    router.refresh();
  }

  return (
    <header className="glass border-b border-slate-200/70 px-6 py-3.5 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="text-lg font-bold text-slate-900 truncate">{title}</h1>
        <span className="hidden sm:inline-flex items-center rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold px-2.5 py-1 ring-1 ring-brand-200">
          {role.replace("_", " ")}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-slate-500 hidden lg:block max-w-[180px] truncate">
          {username}
        </span>

        <a
          href="/"
          title="Back to website"
          className="p-2 rounded-xl text-slate-500 hover:text-brand-700 hover:bg-brand-50 transition-colors"
        >
          <ArrowLeft size={16} />
        </a>

        <a
          href="/admin/change-password"
          title="Change password"
          className="p-2 rounded-xl text-slate-500 hover:text-brand-700 hover:bg-brand-50 transition-colors"
        >
          <Key size={16} />
        </a>

        <button
          onClick={handleSignOut}
          title="Sign out"
          className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
