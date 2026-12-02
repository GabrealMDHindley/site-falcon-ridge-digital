import Magnetic from "./Magnetic";
import TrackedLink from "./TrackedLink";
import { CTA_LABEL } from "@/data/site";

// The only button on the page. Every instance scrolls to the on-page calendar.
export default function CtaButton({ location, className = "" }: { location: string; className?: string }) {
  return (
    <Magnetic>
      <TrackedLink
        href="#book"
        params={{ location }}
        className={`inline-flex items-center gap-2 rounded-full bg-accent px-8 py-4 font-mono text-sm font-bold uppercase tracking-wide text-ground shadow-[0_12px_40px_-12px_rgba(12,204,175,0.7)] transition hover:bg-white ${className}`}
      >
        {CTA_LABEL}
        <span aria-hidden="true">&rarr;</span>
      </TrackedLink>
    </Magnetic>
  );
}
