"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/events", label: "Events" },
  { href: "/district", label: "District" },
  { href: "/booklets", label: "Booklets" },
  { href: "/history", label: "History" },
  { href: "/records", label: "Records" },
];

export default function SiteNav({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled ? "glass shadow-[0_4px_24px_-8px_rgba(16,24,40,0.15)]" : "bg-transparent"
      )}
    >
      <nav className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="relative">
            <Image
              src="/19thDistrict.png"
              alt="19th Episcopal District"
              width={38}
              height={38}
              className="rounded-full ring-2 ring-brand-600/20
               group-hover:ring-brand-600/50 transition-shadow"
            />
          </span>
          <span className="leading-tight">
            <span className="block font-bold text-slate-900 text-[15px]">19th Episcopal District</span>
            <span className="block text-[11px] font-medium tracking-wide text-brand-700 uppercase">
              YPD </span>
          </span>
        </Link>

        {/* Desktop links */}

      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden glass border-t border-slate-200/60 px-4 py-3 space-y-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href={signedIn ? "/admin" : "/auth/sign-in"}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-brand-700 hover:bg-brand-50"
          >
            {signedIn ? "Dashboard" : "Admin Login"}
          </Link>
        </div>
      )}
    </header>
  );
}
