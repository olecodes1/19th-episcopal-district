import { Metadata } from "next";
export const metadata: Metadata = { title: "Media & History" };
export const dynamic = "force-dynamic";

export default function mediaPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-800">Media & History</h1>
      <div className="card p-8 text-center text-gray-400">
        <p className="text-lg mb-2">Phase in progress</p>
        <p className="text-sm">This module will be built in the next phase. API: <code className="bg-gray-100 px-1 rounded">/api/media</code></p>
      </div>
    </div>
  );
}
