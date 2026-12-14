"use client";

import { motion, useReducedMotion } from "framer-motion";

const hidden = { opacity: 0, y: "0.6em", rotateX: 55, filter: "blur(8px)" };
const shown = { opacity: 1, y: "0em", rotateX: 0, filter: "blur(0px)" };

// Negative top margin would skip headings parked at the top of the
// viewport (hash jump to #book). Bottom inset still waits until a heading
// has entered, so the reveal plays instead of already being settled.
const inView = { once: true, margin: "0px 0px -8% 0px" } as const;

type Tag = "span" | "p" | "h1" | "h2" | "h3";

// Per-word 3D reveal — each word rotates up out of a blur into place. Used
// for every heading sitewide; `immediate` plays on mount (hero), otherwise
// it waits until scrolled into view.
export default function KineticText({
  text,
  as = "span",
  className = "",
  immediate = false,
  delay = 0,
  stagger = 0.045,
  highlights = [],
}: {
  text: string;
  as?: Tag;
  className?: string;
  immediate?: boolean;
  delay?: number;
  stagger?: number;
  /** Words (exact, punctuation-insensitive) rendered in the brand-teal key-phrase color. */
  highlights?: readonly string[];
}) {
  const reduce = useReducedMotion();
  const Tag = as;
  const words = text.split(" ");
  const isKey = (w: string) => highlights.includes(w.replace(/[^\w$%&-]/g, ""));

  if (reduce) {
    return (
      <Tag className={className}>
        {words.map((word, i) => (
          <span key={i} className={isKey(word) ? "key-phrase" : undefined}>
            {word}
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </Tag>
    );
  }

  return (
    <Tag className={className} style={{ perspective: 800 }}>
      {words.map((word, i) => (
        <span key={i}>
          {/* Clip the 3D/blur overflow so words cannot paint into the
              following cards (FAQ, calendar) while they rotate up.
              Equal padding and negative margin cancel, so settled line
              boxes match the reduced-motion path. */}
          <span className="inline-block overflow-hidden align-bottom py-[0.18em] -my-[0.18em]">
            <motion.span
              className={`inline-block${isKey(word) ? " key-phrase" : ""}`}
              style={{ transformOrigin: "50% 100%", willChange: "transform, opacity, filter" }}
              initial={hidden}
              {...(immediate ? { animate: shown } : { whileInView: shown, viewport: inView })}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: delay + i * stagger }}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
