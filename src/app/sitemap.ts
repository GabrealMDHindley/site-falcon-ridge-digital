import type { MetadataRoute } from "next";
import { getPublishedInsights, insightPath, INSIGHTS_PATH, parseIsoDate } from "@/lib/insights";
import { absoluteUrl } from "@/lib/siteUrl";

// Public pages only. /confirmation is deliberately excluded (noindex, cookie-gated).
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const articles = getPublishedInsights().map((article) => ({
    url: absoluteUrl(insightPath(article.slug)),
    lastModified: parseIsoDate(article.dateModified),
  }));

  return [
    { url: absoluteUrl("/"), lastModified },
    { url: absoluteUrl("/privacy"), lastModified },
    { url: absoluteUrl(INSIGHTS_PATH), lastModified },
    ...articles,
  ];
}
