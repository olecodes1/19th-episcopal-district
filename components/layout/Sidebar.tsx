"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, Church, MapPin, Layers,
  CalendarDays, Image as ImageIcon, BookOpen, BarChart3,
  Trash2, BookMarked, UserCog, ArrowLeft, LogOut,
} from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";

interface SidebarProps {
  user: { username?: string | null; role?: string };
}

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Members", href: "/admin/members", icon: Users },
  { label: "Conferences", href: "/admin/conferences", icon: Layers },
  { label: "Areas", href: "/admin/areas", icon: MapPin },
  { label: "Churches", href: "/admin/churches", icon: Church },
  { label: "Events", href: "/admin/events", icon: CalendarDays },
  { label: "Media & History", href: "/admin/media", icon: ImageIcon },
  { label: "Stories", href: "/admin/history/stories", icon: BookOpen },
  { label: "Legacy Leaders", href: "/admin/history/leaders", icon: BookMarked },
  { label: "Milestones", href: "/admin/history/milestones", icon: BookMarked },
  { label: "YPD Booklet", href: "/admin/history/booklet", icon: BookMarked },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
  { label: "Recycle Bin", href: "/admin/recycle-bin", icon: Trash2 },
];

const superadminItems: NavItem[] = [
  { label: "Users", href: "/admin/users", icon: UserCog },
];

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const items = [...navItems, ...(user.role === "superadmin" ? superadminItems : [])];

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/auth/sign-in");
    router.refresh();
  }

  return (
    <aside className="hidden md:flex flex-col w-60 shrink-0 bg-gradient-to-b from-brand-900 via-brand-900 to-emerald-950 text-white">
      {/* Brand */}
      <Link href="/admin" className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <Image
          src="/19thDistrict.png"
          alt="Logo"
          width={36}
          height={36}
          className="rounded-full ring-2 ring-white/20"
        />
        <span className="leading-tight">
          <span className="block text-sm font-bold">19th Episcopal District</span>
          <span className="block text-[10px] font-semibold tracking-[0.18em] uppercase text-brand-300">
            Admin Portal
          </span>
        </span>
      </Link>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-bold tracking-[0.18em] uppercase text-brand-300/70">
          Manage
        </p>
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all",
                active
                  ? "bg-white/15 text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                  : "text-brand-100/80 hover:bg-white/10 hover:text-white"
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-gold-400" />
              )}
              <Icon
                size={17}
                className={cn("shrink-0 transition-colors", active ? "text-gold-300" : "text-brand-300/70 group-hover:text-brand-200")}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 pb-4 space-y-1 border-t border-white/10 pt-4">
        <Link
          href="/"
          className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-brand-100/80 hover:bg-white/10 hover:text-white transition-all"
        >
          <ArrowLeft size={16} className="text-brand-300/70" />
          Back to Website
        </Link>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-brand-100/80 hover:bg-white/10 hover:text-white transition-all"
        >
          <LogOut size={16} className="text-brand-300/70" />
          Sign Out
        </button>
        <div className="px-3.5 pt-2">
          <div className="text-xs font-semibold text-white truncate">{user.username}</div>
          <div className="text-[11px] text-brand-300 capitalize">
            {user.role?.replace("_", " ")}
          </div>
        </div>
      </div>
    </aside>
  );
}
