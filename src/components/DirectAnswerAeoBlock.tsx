import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import TrackedLink from "@/components/TrackedLink";
import { CTA_LABEL, site } from "@/data/site";
import {
  formatIsoDate,
  getRelatedInsights,
  insightPath,
  INSIGHTS_PATH,
  type InsightArticle,
} from "@/lib/insights";
import { articleJsonLd, breadcrumbListJsonLd, faqPageJsonLd } from "@/lib/schema";
import { absoluteUrl } from "@/lib/siteUrl";

const card = "glass-card p-6 sm:p-7";

const ctaClassName =
  "inline-flex items-center gap-2 rounded-full bg-accent px-8 py-4 font-mono text-sm font-bold uppercase tracking-wide text-ground shadow-[0_12px_40px_-12px_rgba(12,204,175,0.7)] transition hover:bg-white";

function Breadcrumb({
  items,
}: {
  items: readonly { name: string; href: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-ink-dim">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.href} className="flex items-center gap-2">
              {index > 0 && (
                <span aria-hidden="true" className="text-ink-dim/50">
                  /
                </span>
              )}
              {last ? (
                <span aria-current="page" className="text-ink">
                  {item.name}
                </span>
              ) : (
                <Link href={item.href} className="underline-offset-2 hover:underline">
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function ContextualCta({ location }: { location: string }) {
  return (
    <TrackedLink href="/" params={{ location }} className={ctaClassName}>
      {CTA_LABEL}
      <span aria-hidden="true">&rarr;</span>
    </TrackedLink>
  );
}

/**
 * Direct-Answer AEO block for an insights article: question + self-contained
 * answer, optional comparison table or numbered steps, byline, FAQ with
 * FAQPage JSON-LD, Article + BreadcrumbList JSON-LD, related insights, and a
 * CTA back to `/`.
 */
export default function DirectAnswerAeoBlock({ article }: { article: InsightArticle }) {
  const url = absoluteUrl(insightPath(article.slug));
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Insights", href: INSIGHTS_PATH },
    { name: article.title, href: insightPath(article.slug) },
  ];
  const related = getRelatedInsights(article);

  return (
    <article className="px-6 pb-24 pt-36 sm:px-8 md:pb-32">
      <JsonLd
        data={breadcrumbListJsonLd(
          crumbs.map((crumb) => ({ name: crumb.name, path: crumb.href })),
        )}
      />
      <JsonLd
        data={articleJsonLd({
          url,
          headline: article.title,
          description: article.description,
          datePublished: article.datePublished,
          dateModified: article.dateModified,
          author: article.author,
        })}
      />
      {article.faqs.length > 0 && <JsonLd data={faqPageJsonLd(article.faqs)} />}

      <div className="mx-auto max-w-3xl">
        <Breadcrumb items={crumbs} />

        <header className="mt-8">
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-accent-deep">Insights</p>
          <h1 className="mt-4 text-balance font-display text-4xl font-medium leading-tight sm:text-5xl">
            {article.title}
          </h1>
          <p className="mt-5 text-sm text-ink-dim">
            By {article.author} · Last updated {formatIsoDate(article.dateModified)}
          </p>
        </header>

        <section className="mt-12" aria-labelledby="direct-answer-heading">
          <h2
            id="direct-answer-heading"
            className="font-display text-2xl font-semibold leading-snug sm:text-3xl"
          >
            {article.question}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-dim">{article.answer}</p>
        </section>

        {article.table && (
          <section className="mt-10" aria-labelledby="insight-table-heading">
            {article.table.caption ? (
              <h2 id="insight-table-heading" className="sr-only">
                {article.table.caption}
              </h2>
            ) : (
              <h2 id="insight-table-heading" className="sr-only">
                Comparison
              </h2>
            )}
            <div className={`${card} overflow-x-auto`}>
              {article.table.caption && (
                <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-accent-deep">
                  {article.table.caption}
                </p>
              )}
              <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
                <thead>
                  <tr>
                    {article.table.headers.map((header) => (
                      <th
                        key={header}
                        scope="col"
                        className="border-b border-white/10 pb-3 pr-4 font-mono text-xs uppercase tracking-[0.16em] text-accent-deep"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {article.table.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className="border-b border-white/5 py-3 pr-4 text-ink-dim">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {article.steps && article.steps.length > 0 && (
          <section className="mt-10" aria-labelledby="insight-steps-heading">
            <h2 id="insight-steps-heading" className="font-display text-2xl font-semibold">
              How to do it
            </h2>
            <ol className="mt-6 grid gap-4">
              {article.steps.map((step, index) => (
                <li key={step.title} className={card}>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent-deep">
                    Step {index + 1}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 text-ink-dim">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {article.sections?.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="font-display text-2xl font-semibold">{section.heading}</h2>
            <p className="mt-4 leading-relaxed text-ink-dim">{section.body}</p>
          </section>
        ))}

        {article.faqs.length > 0 && (
          <section className="mt-14" aria-labelledby="insight-faq-heading">
            <h2 id="insight-faq-heading" className="font-display text-2xl font-semibold">
              Questions owners ask
            </h2>
            <dl className="mt-6 space-y-4">
              {article.faqs.map((faq) => (
                <div key={faq.question} className={card}>
                  <dt className="font-display text-lg font-semibold">{faq.question}</dt>
                  <dd className="mt-2 text-ink-dim">{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-14" aria-labelledby="related-insights-heading">
            <h2 id="related-insights-heading" className="font-display text-2xl font-semibold">
              Related insights
            </h2>
            <ul className="mt-6 grid gap-4">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={insightPath(item.slug)}
                    className={`${card} block no-underline transition hover:border-accent/50`}
                  >
                    <p className="font-display text-lg font-semibold text-ink">{item.title}</p>
                    <p className="mt-2 text-sm text-ink-dim">{item.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <aside className="mt-16 rounded-2xl border border-accent/30 bg-accent/5 p-6 text-center sm:p-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            {site.eyebrow}
          </p>
          <p className="mt-3 font-display text-xl sm:text-2xl">{site.headline}</p>
          <p className="mx-auto mt-3 max-w-xl text-ink-dim">{site.trustLine}</p>
          <div className="mt-6 flex justify-center">
            <ContextualCta location="insights-article" />
          </div>
        </aside>
      </div>
    </article>
  );
}
