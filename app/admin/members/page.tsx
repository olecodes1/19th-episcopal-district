/**
 * /admin/members — member list with filters and pagination.
 * Replicates views/members.php
 */

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getConferenceScope } from "@/lib/auth/roles";
import { redirect } from "next/navigation";
import Link from "next/link";
import MemberFilters from "@/components/members/MemberFilters";
import MemberTable from "@/components/members/MemberTable";
import Pagination from "@/components/shared/Pagination";
import { UserPlus, Download } from "lucide-react";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Members" };

const PER_PAGE = 50;

interface SearchParams {
  [key: string]: string | undefined;
  search?: string;
  gender?: string;
  component?: string;
  conferenceId?: string;
  joinedYpd?: string;
  fullMemberOfChurch?: string;
  occupationalStatus?: string;
  page?: string;
}

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1") || 1);
  const skip = (page - 1) * PER_PAGE;

  const requestedConferenceId = sp.conferenceId ? parseInt(sp.conferenceId) : null;
  const scope = getConferenceScope(session.user, requestedConferenceId);
  // Unassigned conference_admin sees no data (-1 matches no conference).
  const effectiveConferenceId =
    scope.kind === "conference" ? scope.conferenceId : scope.kind === "none" ? -1 : undefined;

  const where: Prisma.MemberWhereInput = {
    deletedAt: null,
    ...(sp.search && {
      OR: [
        { name: { contains: sp.search, mode: "insensitive" } },
        { surnameName: { contains: sp.search, mode: "insensitive" } },
        { contact: { contains: sp.search } },
      ],
    }),
    ...(sp.gender && { gender: sp.gender }),
    ...(sp.component && { component: sp.component }),
    ...(effectiveConferenceId !== undefined && { conferenceId: effectiveConferenceId }),
    ...(sp.joinedYpd && { joinedYpd: sp.joinedYpd }),
    ...(sp.fullMemberOfChurch && {
      fullMemberOfChurch: sp.fullMemberOfChurch,
    }),
    ...(sp.occupationalStatus && {
      occupationalStatus: sp.occupationalStatus,
    }),
  };

  const [total, members, conferences] = await Promise.all([
    db.member.count({ where }),
    db.member.findMany({
      where,
      skip,
      take: PER_PAGE,
      orderBy: [{ surnameName: "asc" }, { name: "asc" }],
      include: {
        conference: { select: { conferenceName: true } },
        church: { select: { localChurchName: true } },
      },
    }),
    session.user.role === "superadmin"
      ? db.conference.findMany({ orderBy: { conferenceName: "asc" } })
      : Promise.resolve([]),
  ]);

  const totalPages = Math.ceil(total / PER_PAGE);

  // Export honours the active filters.
  const exportParams = new URLSearchParams({ type: "members" });
  for (const key of [
    "search", "gender", "component", "conferenceId",
    "joinedYpd", "fullMemberOfChurch", "occupationalStatus",
  ]) {
    const v = sp[key];
    if (v) exportParams.set(key, v);
  }
  const exportHref = `/api/export?${exportParams.toString()}`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Members</h1>
          <p className="text-sm text-gray-500">{total.toLocaleString()} member{total !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex gap-2">
          <a href={exportHref} className="btn-secondary text-sm">
            <Download size={14} /> Export CSV
          </a>
          <Link href="/admin/members/new" className="btn-primary text-sm">
            <UserPlus size={14} /> Add Member
          </Link>
        </div>
      </div>

      {/* Filters */}
      <MemberFilters
        conferences={conferences.map((c) => ({
          id: c.conferenceId,
          name: c.conferenceName,
        }))}
        currentFilters={{
          search: sp.search,
          gender: sp.gender,
          component: sp.component,
          conferenceId: sp.conferenceId,
          joinedYpd: sp.joinedYpd,
          fullMemberOfChurch: sp.fullMemberOfChurch,
          occupationalStatus: sp.occupationalStatus,
        }}
        isSuperAdmin={session.user.role === "superadmin"}
      />

      {/* Table */}
      <MemberTable members={members} />

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          baseParams={sp}
        />
      )}
    </div>
  );
}
