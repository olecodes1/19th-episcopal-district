"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import type { ReactNode, MouseEvent } from "react";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Card with a soft spotlight that follows the cursor plus a subtle tilt —
 * the React Bits SpotlightCard pattern, tuned for a light theme.
 */
export default function SpotlightCard({ children, className }: SpotlightCardProps) {
  const mx = useMotionValue(-400);
  const my = useMotionValue(-400);
  const rx = useSpring(mx, { stiffness: 120, damping: 20 });
  const ry = useSpring(my, { stiffness: 120, damping: 20 });
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${rx}px ${ry}px, rgba(21,128,61,0.09), transparent 55%)`;

  function onMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    rx.set(e.clientX - rect.left);
    ry.set(e.clientY - rect.top);
  }

  return (
    <div className={`group relative ${className ?? ""}`} onMouseMove={onMove}>
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: spotlight }}
      />
      <div className="relative transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_20px_40px_-16px_rgba(21,128,61,0.25)]">
        {children}
      </div>
    </div>
  );
}
