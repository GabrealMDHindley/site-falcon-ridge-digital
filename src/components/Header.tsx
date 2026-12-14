import Image from "next/image";
import Link from "next/link";
import { site } from "@/data/site";

// Logo only. No menu. The mark links home so inner pages (e.g. /privacy) can return.
export default function Header() {
  return (
    <header className="absolute inset-x-0 top-0 z-50 flex justify-center px-6 pt-6 sm:pt-8">
      <Link href="/" className="flex items-center gap-2.5" aria-label={site.name}>
        <Image src="/brand/mark.png" alt="" width={463} height={402} priority className="h-8 w-auto sm:h-9" />
        <span className="font-display text-sm font-bold uppercase leading-none tracking-[0.14em] text-accent-deep sm:text-base">
          Falcon Ridge <span className="text-ink-dim">Digital</span>
        </span>
      </Link>
    </header>
  );
}
