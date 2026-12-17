import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import LeadersManager from "@/components/history/LeadersManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Legacy Leaders" };

export default async function LeadersPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");
  if (session.user.role === "pending") return null;

  const leaders = await db.legacyLeader.findMany({
    orderBy: [{ roleType: "asc" }, { startYear: "asc" }],
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Legacy Leaders</h1>
        <p className="text-sm text-slate-500">Bishops, Directors, Presidents and Mother Directors who served the district.</p>
      </div>
      <LeadersManager leaders={leaders} />
    </div>
  );
}
