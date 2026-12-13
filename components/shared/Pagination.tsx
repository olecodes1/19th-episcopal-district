"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  currentPage: number;
  totalPages: number;
  baseParams?: Record<string, string | undefined>;
}

export default function Pagination({ currentPage, totalPages, baseParams = {} }: Props) {
  const pathname = usePathname();

  function pageHref(p: number) {
    const params = new URLSearchParams();
    Object.entries(baseParams).forEach(([k, v]) => { if (v && k !== "page") params.set(k, v); });
    params.set("page", String(p));
    return `${pathname}?${params.toString()}`;
  }

  const pages: (number | "...")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push("...");
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      pages.push(i);
    }
    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <nav className="flex items-center justify-center gap-1 py-2">
      <Link
        href={pageHref(currentPage - 1)}
        className={cn(
          "p-2 rounded hover:bg-gray-100 transition-colors",
          currentPage === 1 && "pointer-events-none opacity-40"
        )}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </Link>

      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`dot-${i}`} className="px-2 text-gray-400">…</span>
        ) : (
          <Link
            key={p}
            href={pageHref(p)}
            className={cn(
              "w-8 h-8 flex items-center justify-center rounded text-sm transition-colors",
              p === currentPage
                ? "bg-green-600 text-white font-medium"
                : "hover:bg-gray-100 text-gray-700"
            )}
          >
            {p}
          </Link>
        )
      )}

      <Link
        href={pageHref(currentPage + 1)}
        className={cn(
          "p-2 rounded hover:bg-gray-100 transition-colors",
          currentPage === totalPages && "pointer-events-none opacity-40"
        )}
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </Link>
    </nav>
  );
}
