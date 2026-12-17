import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import PageHero from "@/components/public/PageHero";
import Reveal from "@/components/anim/Reveal";
import SpotlightCard from "@/components/anim/SpotlightCard";
import {
  Camera,
  BookOpen,
  Award,
  FileText,
  Lightbulb,
  FolderOpen,
  HardDrive,
} from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Records" };

interface FolderCard {
  title: string;
  desc: string;
  icon: typeof Camera;
  env: string;
}

const folders: FolderCard[] = [
  {
    title: "Photos & Videos",
    desc: "Any YPD events, day, moment, celebration photos, choir performances, sports days, annual conferences — any YPD moment captured on camera!",
    icon: Camera,
    env: "GOOGLE_DRIVE_PHOTOS_URL",
  },
  {
    title: "Programmes & Booklets",
    desc: "Convention, Seminar, Leadership, Symposium (etc) programmes, anniversary booklets *.",
    icon: BookOpen,
    env: "GOOGLE_DRIVE_PROGRAMMES_URL",
  },
  {
    title: "Certificates & Awards",
    desc: "Merit awards, long-service certificates, competition placements and recognitions *.",
    icon: Award,
    env: "GOOGLE_DRIVE_CERTIFICATES_URL",
  },
  {
    title: "Minutes, Reports & Registers",
    desc: "Meeting minutes, annual reports, membership registers and attendance records *.",
    icon: FileText,
    env: "GOOGLE_DRIVE_MINUTES_URL",
  },
];

export default function RecordsPage() {
  const fallback = process.env.GOOGLE_DRIVE_RECORDS_URL;
  const links = folders.map((f) => ({
    ...f,
    href: process.env[f.env] || fallback || null,
  }));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />
      <main className="flex-1">
        <PageHero
          eyebrow="Historical Records Drive"
          title="Help Us Preserve Our History"
          subtitle="Share photos, programmes, certificates, minutes and reports so the story of the YPD in the 19th Episcopal District is never lost."
        />

        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
          {/* Why your records matter */}
          <Reveal>
            <div className="card border-l-4 border-brand-600 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                  <HardDrive size={22} />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900">Why your records matter</h2>
              </div>
              <p className="text-slate-600 leading-relaxed">
                The history of the YPD in the 19th Episcopal District lives in{" "}
                <strong className="text-slate-800">cupboards, shoeboxes, old phones and fading memories</strong>,
                all scattered across conferences, areas and local churches. Every year that passes, more of it is lost.
              </p>
              <p className="text-slate-600 leading-relaxed mt-4">
                We are working to <strong className="text-slate-800">centralise and preserve</strong> our
                district&apos;s history in one safe, organised digital archive, the same archive that powers the YPD
                History Booklet. Your contribution, whether a single 1970s photograph, a recent video or media content,
                or a complete set of conference minutes, becomes part of a permanent record for the generations who come
                after us.
              </p>
              <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
                <Lightbulb size={17} className="shrink-0 mt-0.5 text-amber-500" />
                <p>
                  Tip: phone photos of old documents and prints are perfectly fine; good lighting and a flat surface
                  are all you need. Don&apos;t worry about perfect scans; we would rather have the record than lose it.
                </p>
              </div>
            </div>
          </Reveal>

          {/* Upload folders */}
          <div className="grid sm:grid-cols-2 gap-5">
            {links.map((f, i) => {
              const Icon = f.icon;
              return (
                <Reveal key={f.title} delay={i * 0.07} className="h-full">
                  <SpotlightCard className="h-full">
                    <div className="card h-full p-6 flex flex-col">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                          <Icon size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{f.title}</h3>
                      </div>
                      <p className="text-sm text-slate-500 leading-relaxed flex-1">{f.desc}</p>
                      <div className="mt-5">
                        {f.href ? (
                          <a
                            href={f.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary text-sm border-brand-300 text-brand-800 hover:bg-brand-50"
                          >
                            <FolderOpen size={16} />
                            Open Upload Folder
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-400">
                            <FolderOpen size={16} />
                            Upload link coming soon
                          </span>
                        )}
                      </div>
                    </div>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>

          <Reveal>
            <p className="text-xs text-slate-400 text-center">
              * Items marked with an asterisk are especially needed. The folders open in Google Drive, where you can
              upload files directly.
            </p>
          </Reveal>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
