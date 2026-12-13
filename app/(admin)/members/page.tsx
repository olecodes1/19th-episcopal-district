/**
 * /admin/members — member list with filters and pagination.
 * Replicates views/members.php
 */

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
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
  searchParams: SearchParams;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");

  const page = Math.max(1, parseInt(searchParams.page ?? "1"));
  const skip = (page - 1) * PER_PAGE;

  const effectiveConferenceId =
    session.user.role === "conference_admin"
      ? session.user.conferenceId!
      : searchParams.conferenceId
      ? parseInt(searchParams.conferenceId)
      : undefined;

  const where: Prisma.MemberWhereInput = {
    deletedAt: null,
    ...(searchParams.search && {
      OR: [
        { name: { contains: searchParams.search, mode: "insensitive" } },
        { surnameName: { contains: searchParams.search, mode: "insensitive" } },
        { contact: { contains: searchParams.search } },
      ],
    }),
    ...(searchParams.gender && { gender: searchParams.gender }),
    ...(searchParams.component && { component: searchParams.component }),
    ...(effectiveConferenceId && { conferenceId: effectiveConferenceId }),
    ...(searchParams.joinedYpd && { joinedYpd: searchParams.joinedYpd }),
    ...(searchParams.fullMemberOfChurch && {
      fullMemberOfChurch: searchParams.fullMemberOfChurch,
    }),
    ...(searchParams.occupationalStatus && {
      occupationalStatus: searchParams.occupationalStatus,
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
    db.conference.findMany({ orderBy: { conferenceName: "asc" } }),
  ]);

  const totalPages = Math.ceil(total / PER_PAGE);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Members</h1>
          <p className="text-sm text-gray-500">{total.toLocaleString()} member{total !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/export?type=members"
            className="btn-secondary text-sm"
          >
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
          search: searchParams.search,
          gender: searchParams.gender,
          component: searchParams.component,
          conferenceId: searchParams.conferenceId,
          joinedYpd: searchParams.joinedYpd,
          fullMemberOfChurch: searchParams.fullMemberOfChurch,
          occupationalStatus: searchParams.occupationalStatus,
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
          baseParams={searchParams}
        />
      )}
    </div>
  );
}
