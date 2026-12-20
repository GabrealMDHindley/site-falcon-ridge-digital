// XSS-safe JSON-LD builders for AEO surfaces (FAQPage, Article/BlogPosting,
// BreadcrumbList). Do not reuse these from layout.tsx or privacy: those files
// overlap PR #7 and must stay untouched on this branch.
//
// Facts (name, founder, publisher URL, logo) come from src/data/site.ts and
// src/lib/siteUrl.ts. No invented geo, ratings, or reviews.

import { site } from "@/data/site";
import { absoluteUrl } from "@/lib/siteUrl";

export type FaqItem = {
  question: string;
  answer: string;
};

export type BreadcrumbItem = {
  name: string;
  /** Pathname beginning with `/`, or an absolute URL. */
  path: string;
};

export type ArticleJsonLdInput = {
  url: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
  author: string;
};

/** Serialize JSON-LD so a `<` in content cannot break out of the script tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function jsonLdScriptProps(data: unknown): {
  type: "application/ld+json";
  dangerouslySetInnerHTML: { __html: string };
} {
  return {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: serializeJsonLd(data) },
  };
}

export function faqPageJsonLd(faqs: readonly FaqItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function articleJsonLd(input: ArticleJsonLdInput): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": ["Article", "BlogPosting"],
    headline: input.headline,
    description: input.description,
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    url: input.url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": input.url,
    },
    author: {
      "@type": "Person",
      name: input.author,
    },
    publisher: {
      "@type": "Organization",
      name: site.legalName,
      url: site.mainSite,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/brand/logo.png"),
      },
    },
  };
}

export function breadcrumbListJsonLd(
  items: readonly BreadcrumbItem[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path.startsWith("http") ? item.path : absoluteUrl(item.path),
    })),
  };
}
