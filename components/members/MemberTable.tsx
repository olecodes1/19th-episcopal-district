"use client";

import Link from "next/link";
import { componentLabel } from "@/lib/utils";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Member {
  memberId: number;
  name: string;
  surnameName: string;
  gender: string | null;
  component: string | null;
  contact: string | null;
  currentStatus: string;
  joinedYpd: string | null;
  eligibleToVoteConference: string;
  conference: { conferenceName: string } | null;
  church: { localChurchName: string } | null;
}

interface Props {
  members: Member[];
}

export default function MemberTable({ members }: Props) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<number | null>(null);

  async function handleDelete(id: number) {
    if (!confirm("Move this member to the recycle bin?")) return;
    setDeleting(id);
    const res = await fetch(`/api/members/${id}`, { method: "DELETE" });
    setDeleting(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.message ?? "Failed to delete member. Please try again.");
      return;
    }
    router.refresh();
  }

  if (members.length === 0) {
    return (
      <div className="card p-10 text-center text-gray-400">
        No members found. Try adjusting your filters.
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Gender</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Component</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Conference</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Church</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Joined YPD</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Vote</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Contact</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {members.map((m) => (
              <tr key={m.memberId} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-800">
                  {m.surnameName}, {m.name}
                </td>
                <td className="px-4 py-3 text-gray-600">{m.gender ?? "—"}</td>
                <td className="px-4 py-3">
                  {m.component ? (
                    <span className="badge-blue">{componentLabel(m.component)}</span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-600 max-w-[140px] truncate">
                  {m.conference?.conferenceName ?? "—"}
                </td>
                <td className="px-4 py-3 text-gray-600 max-w-[140px] truncate">
                  {m.church?.localChurchName ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <span className={m.joinedYpd === "Yes" ? "badge-green" : "badge-gray"}>
                    {m.joinedYpd ?? "—"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={
                      m.eligibleToVoteConference === "Yes" ? "badge-green" : "badge-gray"
                    }
                  >
                    {m.eligibleToVoteConference}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600">{m.contact ?? "—"}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Link
                      href={`/admin/members/${m.memberId}`}
                      className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Edit"
                    >
                      <Pencil size={14} />
                    </Link>
                    <button
                      onClick={() => handleDelete(m.memberId)}
                      disabled={deleting === m.memberId}
                      className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
