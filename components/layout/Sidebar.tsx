"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, Church, MapPin, Layers,
  CalendarDays, Image as ImageIcon, BookOpen, BarChart3,
  Trash2, BookMarked, UserCog, type LucideIcon,
} from "lucide-react";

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
  { label: "YPD Booklet", href: "/admin/history/booklet", icon: BookMarked },
  { label: "Reports", href: "/admin/reports", icon: BarChart3 },
  { label: "Recycle Bin", href: "/admin/recycle-bin", icon: Trash2 },
];

const superadminItems: NavItem[] = [
  { label: "Users", href: "/admin/users", icon: UserCog },
];

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <aside className="hidden md:flex flex-col w-56 bg-green-800 text-white shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-green-700">
        <Image src="/19thDistrict.png" alt="Logo" width={32} height={32} className="rounded-full" />
        <span className="text-sm font-semibold leading-tight">19th Episcopal District</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {[...navItems, ...(user.role === "superadmin" ? superadminItems : [])].map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
                active
                  ? "bg-white/20 text-white font-medium"
                  : "text-green-200 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User info */}
      <div className="px-4 py-3 border-t border-green-700 text-xs text-green-300">
        <div className="font-medium text-white">{user.username}</div>
        <div className="capitalize">{user.role?.replace("_", " ")}</div>
      </div>
    </aside>
  );
}
