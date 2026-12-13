"use client";

import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { Search, X } from "lucide-react";

interface Conference { id: number; name: string; }

interface Props {
  conferences: Conference[];
  currentFilters: {
    search?: string;
    gender?: string;
    component?: string;
    conferenceId?: string;
    joinedYpd?: string;
    fullMemberOfChurch?: string;
    occupationalStatus?: string;
  };
  isSuperAdmin: boolean;
}

export default function MemberFilters({ conferences, currentFilters, isSuperAdmin }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  const [filters, setFilters] = useState({
    search: currentFilters.search ?? "",
    gender: currentFilters.gender ?? "",
    component: currentFilters.component ?? "",
    conferenceId: currentFilters.conferenceId ?? "",
    joinedYpd: currentFilters.joinedYpd ?? "",
    fullMemberOfChurch: currentFilters.fullMemberOfChurch ?? "",
    occupationalStatus: currentFilters.occupationalStatus ?? "",
  });

  function apply(overrides: Partial<typeof filters> = {}) {
    const merged = { ...filters, ...overrides };
    const params = new URLSearchParams();
    Object.entries(merged).forEach(([k, v]) => { if (v) params.set(k, v); });
    router.push(`${pathname}?${params.toString()}`);
  }

  function clear() {
    setFilters({
      search: "", gender: "", component: "", conferenceId: "",
      joinedYpd: "", fullMemberOfChurch: "", occupationalStatus: "",
    });
    router.push(pathname);
  }

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="card p-4 space-y-3">
      {/* Search + clear row */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search name or contact…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            onKeyDown={(e) => { if (e.key === "Enter") apply(); }}
            className="field-input pl-8"
          />
        </div>
        <button onClick={() => apply()} className="btn-primary text-sm px-3">
          Search
        </button>
        {hasFilters && (
          <button onClick={clear} className="btn-secondary text-sm px-3">
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {/* Filter row */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
        <select
          value={filters.gender}
          onChange={(e) => { const v = e.target.value; setFilters((f) => ({ ...f, gender: v })); apply({ gender: v }); }}
          className="field-input text-sm"
        >
          <option value="">All Genders</option>
          <option value="M">Male</option>
          <option value="F">Female</option>
        </select>

        <select
          value={filters.component}
          onChange={(e) => { const v = e.target.value; setFilters((f) => ({ ...f, component: v })); apply({ component: v }); }}
          className="field-input text-sm"
        >
          <option value="">All Components</option>
          <option value="MB">Mother Sunbeam</option>
          <option value="AS">Allen Stars</option>
          <option value="Y">Youth</option>
          <option value="YA">Young Adults</option>
        </select>

        {isSuperAdmin && (
          <select
            value={filters.conferenceId}
            onChange={(e) => { const v = e.target.value; setFilters((f) => ({ ...f, conferenceId: v })); apply({ conferenceId: v }); }}
            className="field-input text-sm"
          >
            <option value="">All Conferences</option>
            {conferences.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}

        <select
          value={filters.joinedYpd}
          onChange={(e) => { const v = e.target.value; setFilters((f) => ({ ...f, joinedYpd: v })); apply({ joinedYpd: v }); }}
          className="field-input text-sm"
        >
          <option value="">Joined YPD (all)</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>

        <select
          value={filters.fullMemberOfChurch}
          onChange={(e) => { const v = e.target.value; setFilters((f) => ({ ...f, fullMemberOfChurch: v })); apply({ fullMemberOfChurch: v }); }}
          className="field-input text-sm"
        >
          <option value="">Full Member (all)</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
      </div>
    </div>
  );
}
