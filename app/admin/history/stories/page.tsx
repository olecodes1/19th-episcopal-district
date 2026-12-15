import { Metadata } from "next";
export const metadata: Metadata = { title: "Story Pages" };
export const dynamic = "force-dynamic";

export default function StoriesPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-800">Story Pages</h1>
      <div className="card p-8 text-center text-gray-400">
        <p className="text-lg mb-2">Phase 7 — Media & History</p>
        <p className="text-sm">Story pages with rich text editor (Tiptap) will be built here.</p>
      </div>
    </div>
  );
}
