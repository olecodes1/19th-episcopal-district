import Link from "next/link";
import Image from "next/image";

const cols = [
  {
    title: "Explore",
    links: [
      { href: "/about", label: "About" },
      { href: "/events", label: "Events" },
      { href: "/district", label: "District" },
      { href: "/booklets", label: "Booklets" },
      { href: "/history", label: "History" },
      { href: "/records", label: "Records" },
    ],
  },
];

export default function PublicFooter() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-[2fr_1fr]">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <Image src="/19thDistrict.png" alt="Logo" width={40} height={40} className="rounded-full" />
            <div>
              <div className="font-bold text-white">19th Episcopal District</div>
              <div className="text-xs text-brand-400 font-medium tracking-wide uppercase">YPCD</div>
            </div>
          </div>
          <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
            Nurturing children and young people in the Episcopal/Anglican tradition of Southern Africa —
            across conferences, areas and local churches.
          </p>
        </div>
        {cols.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-semibold text-white mb-3">{col.title}</h3>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-slate-400 hover:text-brand-400 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} 19th Episcopal District — YPCD</span>
          <Link href="/auth/sign-in" className="hover:text-slate-300 transition-colors">
            Admin Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
