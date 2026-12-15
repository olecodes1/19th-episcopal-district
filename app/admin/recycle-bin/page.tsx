import { Metadata } from "next";
export const metadata: Metadata = { title: "Recycle Bin" };
export const dynamic = "force-dynamic";

export default function recyclebinPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-800">Recycle Bin</h1>
      <div className="card p-8 text-center text-gray-400">
        <p className="text-lg mb-2">Phase in progress</p>
        <p className="text-sm">This module will be built in the next phase. API: <code className="bg-gray-100 px-1 rounded">/api/recycle-bin</code></p>
      </div>
    </div>
  );
}
