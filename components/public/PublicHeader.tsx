import Link from "next/link";
import Image from "next/image";
import { getSession } from "@/lib/auth";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/events", label: "Events" },
  { href: "/churches", label: "Churches" },
  { href: "/history", label: "History" },
];

export default async function PublicHeader() {
  const session = await getSession().catch(() => null);
  const signedIn = !!session?.user;

  return (
    <nav className="bg-green-700 text-white px-6 py-3 flex items-center justify-between shadow sticky top-0 z-10">
      <Link href="/" className="flex items-center gap-3">
        <Image src="/19thDistrict.png" alt="Logo" width={36} height={36} className="rounded-full" />
        <span className="font-semibold text-lg">19th Episcopal District</span>
      </Link>
      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center gap-4 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-green-100 hover:text-white transition-colors">
              {l.label}
            </Link>
          ))}
        </div>
        <Link
          href={signedIn ? "/admin" : "/auth/sign-in"}
          className="bg-white text-green-700 text-sm font-medium px-4 py-1.5 rounded-md hover:bg-green-50 transition-colors"
        >
          {signedIn ? "Dashboard" : "Admin Login"}
        </Link>
      </div>
    </nav>
  );
}
