import { db } from "@/lib/db";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import { Church, MapPin, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Churches" };

export default async function ChurchesPage() {
  const churches = await db.church.findMany({
    where: { status: "active" },
    orderBy: { localChurchName: "asc" },
    include: {
      conference: { select: { conferenceName: true } },
      area: { select: { areaName: true } },
      _count: { select: { members: { where: { deletedAt: null } } } },
    },
  });

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-12">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Our Churches</h1>
        <p className="text-gray-500 mb-8">
          {churches.length} local churches across the district.
        </p>

        {churches.length === 0 ? (
          <div className="card p-8 text-center text-gray-400">No churches recorded yet.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {churches.map((c) => (
              <div key={c.churchId} className="card p-5">
                <div className="flex items-start gap-3">
                  <Church size={20} className="text-green-700 mt-0.5 shrink-0" />
                  <div>
                    <h2 className="font-semibold text-gray-800">{c.localChurchName}</h2>
                    <div className="flex flex-col gap-1 text-sm text-gray-500 mt-1.5">
                      {c.conference && <span>{c.conference.conferenceName}</span>}
                      {c.area?.areaName && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} /> {c.area.areaName}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Users size={12} /> {c._count.members} YPD member{c._count.members === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
