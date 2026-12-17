import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import ConferencesManager from "@/components/conferences/ConferencesManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Conferences" };

export default async function ConferencesPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const conferences = await db.conference.findMany({
    orderBy: { conferenceName: "asc" },
    include: {
      _count: { select: { members: { where: { deletedAt: null } }, churches: true, areas: true, events: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Conferences</h1>
        <p className="text-sm text-slate-500">The five conferences of the 19th Episcopal District.</p>
      </div>
      <ConferencesManager conferences={conferences} isSuperadmin={session.user.role === "superadmin"} />
    </div>
  );
}
