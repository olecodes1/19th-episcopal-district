import type { ReactNode } from "react";
import Reveal from "@/components/anim/Reveal";

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}

/** Consistent hero band for public pages. */
export default function PageHero({ eyebrow, title, subtitle, children }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br
     from-brand-800 via-brand-700 to-teal-700 text-white">
      <div className="blob bg-white/10 w-80 h-80 -top-24 -right-24" />
      <div className="blob bg-gold-400/20 w-72 h-72 -bottom-28 -left-20" />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <Reveal>
          {eyebrow && (
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-brand-200 mb-3">
              {eyebrow}
            </p>
          )}
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-4 text-brand-100 text-lg max-w-2xl leading-relaxed">{subtitle}</p>}
          {children}
        </Reveal>
      </div>
    </section>
  );
}
