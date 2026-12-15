import { Metadata } from "next";
export const metadata: Metadata = { title: "Milestones" };
export const dynamic = "force-dynamic";

export default function MilestonesPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-800">Milestones</h1>
      <div className="card p-8 text-center text-gray-400">
        <p className="text-lg mb-2">Phase 7 — Media & History</p>
        <p className="text-sm">District milestones and achievements will be managed here.</p>
      </div>
    </div>
  );
}
