import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import TrackedLink from "@/components/TrackedLink";
import { CTA_LABEL, site } from "@/data/site";
import {
  formatIsoDate,
  getPublishedInsights,
  insightPath,
  INSIGHTS_PATH,
} from "@/lib/insights";
import { breadcrumbListJsonLd } from "@/lib/schema";
import { SHARE_IMAGE, absoluteUrl } from "@/lib/siteUrl";

const TITLE = "Insights for RV park and campground owners";
const DESCRIPTION =
  "Articles for RV park and campground owners from Falcon Ridge Digital, on direct bookings, guest data, and the marketing that fills your sites.";

const crumbs = [
  { name: "Home", path: "/" },
  { name: "Insights", path: INSIGHTS_PATH },
] as const;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: absoluteUrl(INSIGHTS_PATH) },
  openGraph: {
    title: `${TITLE} | Falcon Ridge Digital`,
    description: DESCRIPTION,
    url: absoluteUrl(INSIGHTS_PATH),
    siteName: site.name,
    type: "website",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | Falcon Ridge Digital`,
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

export default function InsightsIndexPage() {
  const articles = getPublishedInsights();

  return (
    <section className="px-6 pb-24 pt-36 sm:px-8 md:pb-32">
      <JsonLd data={breadcrumbListJsonLd(crumbs)} />

      <div className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-dim">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="underline-offset-2 hover:underline">
                Home
              </Link>
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="text-ink-dim/50">
                /
              </span>
              <span aria-current="page" className="text-ink">
                Insights
              </span>
            </li>
          </ol>
        </nav>

        <p className="mt-8 font-mono text-xs uppercase tracking-[0.28em] text-accent-deep">Insights</p>
        <h1 className="mt-4 text-balance font-display text-4xl font-medium leading-tight sm:text-5xl">
          {TITLE}
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-dim">{DESCRIPTION}</p>

        {articles.length === 0 ? (
          <div className="glass-card mt-12 p-8 text-center sm:p-10">
            <p className="font-display text-xl font-semibold">Nothing published yet.</p>
            <p className="mx-auto mt-3 max-w-md text-ink-dim">
              New reading for RV park and campground owners is on the way. In the meantime, book a
              free strategy call and we will look at where your bookings are leaking.
            </p>
            <div className="mt-8 flex justify-center">
              <TrackedLink
                href="/"
                params={{ location: "insights-empty" }}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-8 py-4 font-mono text-sm font-bold uppercase tracking-wide text-ground shadow-[0_12px_40px_-12px_rgba(12,204,175,0.7)] transition hover:bg-white"
              >
                {CTA_LABEL}
                <span aria-hidden="true">&rarr;</span>
              </TrackedLink>
            </div>
          </div>
        ) : (
          <ul className="mt-12 grid gap-5">
            {articles.map((article) => (
              <li key={article.slug}>
                <Link
                  href={insightPath(article.slug)}
                  className="glass-card block p-6 no-underline transition hover:border-accent/50 sm:p-7"
                >
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent-deep">
                    Last updated {formatIsoDate(article.dateModified)}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-ink">{article.title}</h2>
                  <p className="mt-2 text-ink-dim">{article.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
