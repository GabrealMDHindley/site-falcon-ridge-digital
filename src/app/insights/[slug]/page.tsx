import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DirectAnswerAeoBlock from "@/components/DirectAnswerAeoBlock";
import { site } from "@/data/site";
import {
  getPublishedInsight,
  getPublishedInsights,
  insightPath,
} from "@/lib/insights";
import { SHARE_IMAGE, absoluteUrl } from "@/lib/siteUrl";

type InsightPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getPublishedInsights().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: InsightPageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getPublishedInsight(slug);
  if (!article) notFound();

  const url = absoluteUrl(insightPath(article.slug));
  const title = article.title;
  const description = article.description;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | Falcon Ridge Digital`,
      description,
      url,
      siteName: site.name,
      type: "article",
      publishedTime: article.datePublished,
      modifiedTime: article.dateModified,
      authors: [article.author],
      images: [SHARE_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Falcon Ridge Digital`,
      description,
      images: [SHARE_IMAGE],
    },
  };
}

export default async function InsightArticlePage({ params }: InsightPageProps) {
  const { slug } = await params;
  const article = getPublishedInsight(slug);
  if (!article) notFound();

  return <DirectAnswerAeoBlock article={article} />;
}
