"use client";

import { motion } from "motion/react";

interface SplitRevealProps {
  text: string;
  className?: string;
  delay?: number;
  /** Words to render in the gradient accent color. */
  accent?: string[];
}

/** Words rise and de-blur in sequence — React Bits BlurText pattern. */
export default function SplitReveal({ text, className, delay = 0, accent = [] }: SplitRevealProps) {
  const words = text.split(" ");

  return (
    <span className={className} aria-label={text}>
      {words.map((word, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block mr-[0.28em] last:mr-0"
          initial={{ opacity: 0, y: "0.6em", filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{
            duration: 0.7,
            delay: delay + i * 0.07,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {accent.includes(word.replace(/[.,!?]/g, "")) ? (
            <span className="text-gradient">{word}</span>
          ) : (
            word
          )}
        </motion.span>
      ))}
    </span>
  );
}
