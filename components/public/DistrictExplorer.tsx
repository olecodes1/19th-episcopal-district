"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  Search,
  MapPin,
  Users,
  Church as ChurchIcon,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface DistrictChurch {
  id: number;
  name: string;
  members: number;
  active: boolean;
}

export interface DistrictArea {
  id: number;
  name: string;
  president: string | null;
  director: string | null;
  churches: DistrictChurch[];
}

export interface DistrictConference {
  id: number;
  name: string;
  president: string | null;
  director: string | null;
  areas: DistrictArea[];
  churchCount: number;
  activeChurchCount: number;
  memberCount: number;
}

interface Props {
  conferences: DistrictConference[];
}

export default function DistrictExplorer({ conferences }: Props) {
  const [query, setQuery] = useState("");
  const [conferenceId, setConferenceId] = useState<string>("all");
  const [openIds, setOpenIds] = useState<Set<number>>(new Set());

  const q = query.trim().toLowerCase();
  const hay = (v: string | null) => (v ?? "").toLowerCase();

  const filtered = useMemo(() => {
    return conferences
      .filter((c) => conferenceId === "all" || String(c.id) === conferenceId)
      .map((c) => {
        if (!q) return c;
        if (
          hay(c.name).includes(q) ||
          hay(c.president).includes(q) ||
          hay(c.director).includes(q)
        ) {
          return c;
        }
        const areas = c.areas
          .map((a) => {
            if (
              hay(a.name).includes(q) ||
              hay(a.president).includes(q) ||
              hay(a.director).includes(q)
            ) {
              return a;
            }
            return { ...a, churches: a.churches.filter((ch) => hay(ch.name).includes(q)) };
          })
          .filter((a) => a.churches.length > 0);
        return { ...c, areas };
      })
      .filter((c) => c.areas.length > 0);
  }, [conferences, q, conferenceId]);

  const forceOpen = q.length > 0 || conferenceId !== "all";

  const toggle = (id: number) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allOpen = filtered.length > 0 && filtered.every((c) => openIds.has(c.id));

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="card p-4 sm:p-5 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conference, area or church…"
            className="field-input pl-10"
            aria-label="Search district"
          />
        </div>
        <select
          value={conferenceId}
          onChange={(e) => setConferenceId(e.target.value)}
          className="field-input lg:w-72"
          aria-label="Filter by conference"
        >
          <option value="all">All Conferences</option>
          {conferences.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setOpenIds(allOpen ? new Set() : new Set(filtered.map((c) => c.id)))
            }
            className="btn-secondary text-xs px-3.5 py-2"
          >
            {allOpen ? "Collapse All" : "Expand All"}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          No conferences, areas or churches match your search.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => {
            const isOpen = forceOpen || openIds.has(c.id);
            const areaTotal = c.areas.filter((a) => a.id > 0).length;
            return (
              <div key={c.id} className="card overflow-hidden">
                {/* Conference header */}
                <button
                  type="button"
                  onClick={() => toggle(c.id)}
                  className="w-full text-left p-5 flex flex-col
                  sm:flex-row sm:items-center gap-3 hover:bg-brand-50/40 transition-colors"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="shrink-0 w-11 h-11
                    rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                      <Layers size={20} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-900 text-lg leading-snug">{c.name}</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {c.president ? `President: ${c.president}` : "President: —"}
                        {" · "}
                        {c.director ? `Director: ${c.director}` : "Director: —"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="badge badge-green">
                      <MapPin size={12} className="mr-1" /> {areaTotal} area{areaTotal === 1 ? "" : "s"}
                    </span>
                    <span className="badge badge-blue">
                      <ChurchIcon size={12} className="mr-1" /> {c.activeChurchCount} active
                    </span>
                    <span className="badge badge-gray">
                      <Users size={12} className="mr-1" /> {c.memberCount.toLocaleString()} members
                    </span>
                    <ChevronDown
                      size={18}
                      className={cn(
                        "text-slate-400 transition-transform",
                        isOpen && "rotate-180"
                      )}
                    />
                  </div>
                </button>

                {/* Areas + churches */}
                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/60 p-4 sm:p-5 space-y-4">
                    {c.areas.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-4">
                        No areas recorded for this conference yet.
                      </p>
                    ) : (
                      c.areas.map((a) => (
                        <div key={`${c.id}-${a.id}`}
                             className="bg-white rounded-xl border border-slate-200/70 p-4">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
                            <span className="inline-flex items-center
                            gap-1.5 font-semibold text-slate-800">
                              <MapPin size={15} className="text-brand-600" />
                              {a.name}
                            </span>
                            {a.president && (
                              <span className="text-xs text-slate-500">President: {a.president}</span>
                            )}
                            {a.director && (
                              <span className="text-xs text-slate-500">Director: {a.director}</span>
                            )}
                            <span className="badge badge-gray ml-auto">
                              {a.churches.length} church{a.churches.length === 1 ? "" : "es"}
                            </span>
                          </div>
                          {a.churches.length === 0 ? (
                            <p className="text-sm text-slate-400">No churches in this area yet.</p>
                          ) : (
                            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                              {a.churches.map((ch) => (
                                <div
                                  key={ch.id}
                                  className="flex items-center
                                  justify-between gap-3 rounded-lg
                                  border border-slate-100 bg-slate-50/70 px-3 py-2.5"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <ChurchIcon size={15} className="shrink-0 text-slate-400" />
                                    <span className="text-sm font-medium text-slate-800 truncate">
                                      {ch.name}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="badge badge-green">{ch.members}</span>
                                    <span
                                      className={cn(
                                        "badge",
                                        ch.active ? "badge-green" : "badge-yellow"
                                      )}
                                    >
                                      {ch.active ? "Active" : "Inactive"}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
