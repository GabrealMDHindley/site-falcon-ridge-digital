import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/siteUrl";

const DISALLOW = ["/confirmation", "/api/"] as const;

const ALLOWED_CRAWLERS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "PerplexityBot",
  "ClaudeBot",
  "Applebot",
  "GPTBot",
  "Claude-User",
] as const;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: [...DISALLOW] },
      {
        userAgent: [...ALLOWED_CRAWLERS],
        allow: "/",
        disallow: [...DISALLOW],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
