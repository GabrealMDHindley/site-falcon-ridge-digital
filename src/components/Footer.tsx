import { site } from "@/data/site";

// Minimal footer: contact and the legal pages ad platforms expect to find.
export default function Footer() {
  return (
    <footer className="border-t border-white/5 px-6 py-10 text-center text-xs text-ink-dim/80 sm:px-8">
      <p>
        &copy; {new Date().getFullYear()} {site.legalName}. All rights reserved. &middot; {site.phone} &middot;{" "}
        {site.email}
      </p>
      <p className="mt-3 flex justify-center gap-5">
        {site.legal.map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
            {l.label}
          </a>
        ))}
      </p>
      <p className="mx-auto mt-4 max-w-2xl text-[11px] leading-relaxed text-ink-dim/60">
        This site is not part of the Facebook website or Facebook Inc. It is not endorsed by Facebook in any way.
        FACEBOOK is a trademark of Meta Platforms, Inc.
      </p>
    </footer>
  );
}
