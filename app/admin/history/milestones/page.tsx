import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import MilestonesManager from "@/components/history/MilestonesManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Milestones" };

export default async function MilestonesPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const milestones = await db.milestone.findMany({ orderBy: { milestoneYear: "asc" } });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Milestones</h1>
        <p className="text-sm text-slate-500">Key milestones and achievements in the district&apos;s history.</p>
      </div>
      <MilestonesManager milestones={milestones} />
    </div>
  );
}
