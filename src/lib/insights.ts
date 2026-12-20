// Insights article registry for /insights and /insights/[slug].
//
// Phase 1 ships the AEO architecture with zero articles. Do not invent copy,
// stats, geo, testimonials, or reviews. Drop CMO/Content drafts here only
// after captain/Bryce sign off, then set `published: true` to include them
// on the hub, sitemap, and generateStaticParams.

import { site } from "@/data/site";

export const INSIGHTS_PATH = "/insights";

export type InsightFaq = {
  question: string;
  answer: string;
};

export type InsightTable = {
  caption?: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
};

export type InsightStep = {
  title: string;
  body: string;
};

export type InsightSection = {
  heading: string;
  body: string;
};

export type InsightArticle = {
  slug: string;
  title: string;
  description: string;
  /** ISO 8601 calendar date (YYYY-MM-DD). */
  datePublished: string;
  /** ISO 8601 calendar date (YYYY-MM-DD). */
  dateModified: string;
  author: string;
  /**
   * Unpublished drafts stay out of the hub, sitemap, and static params.
   * `/insights/[slug]` calls notFound() for them.
   */
  published: boolean;
  /** Direct-answer H2. Phrase it as the question a park owner would ask. */
  question: string;
  /** Self-contained 40-60 word answer. No em dashes (Bryce copy rule). */
  answer: string;
  /** Comparison or spec table. Use this or `steps` (or both). */
  table?: InsightTable;
  /** Numbered steps slot. Use this or `table` (or both). */
  steps?: readonly InsightStep[];
  /** 4-6 conversational FAQ Q&As. Rendered on-page and as FAQPage JSON-LD. */
  faqs: readonly InsightFaq[];
  relatedSlugs: readonly string[];
  /** Optional body sections after the Direct-Answer AEO block. */
  sections?: readonly InsightSection[];
};

/**
 * Typed registry. Keep this array empty until approved Phase 1 drafts land.
 *
 * Example shape (do not commit unverified copy):
 * {
 *   slug: "example-slug",
 *   title: "...",
 *   description: "...",
 *   datePublished: "2026-12-20",
 *   dateModified: "2026-12-20",
 *   author: site.founder,
 *   published: true,
 *   question: "...?",
 *   answer: "...",
 *   faqs: [], // 4-6 conversational Q&As
 *   relatedSlugs: [],
 * }
 */
export const insights: readonly InsightArticle[] = [];

export function getPublishedInsights(): InsightArticle[] {
  return insights.filter((article) => article.published);
}

export function getInsightBySlug(slug: string): InsightArticle | undefined {
  return insights.find((article) => article.slug === slug);
}

export function getPublishedInsight(slug: string): InsightArticle | undefined {
  const article = getInsightBySlug(slug);
  return article?.published ? article : undefined;
}

export function insightPath(slug: string): string {
  return `${INSIGHTS_PATH}/${slug}`;
}

export function getRelatedInsights(article: InsightArticle): InsightArticle[] {
  const published = new Map(getPublishedInsights().map((item) => [item.slug, item]));
  const related: InsightArticle[] = [];
  for (const slug of article.relatedSlugs) {
    const item = published.get(slug);
    if (item && item.slug !== article.slug) related.push(item);
  }
  return related;
}

export function parseIsoDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

export function formatIsoDate(isoDate: string): string {
  return parseIsoDate(isoDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Default byline for new drafts. Override per article when a named author is approved. */
export const DEFAULT_INSIGHT_AUTHOR = site.founder;
