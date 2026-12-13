import type { MetadataRoute } from "next";
import { SITE_HOST, absoluteUrl } from "@/lib/siteUrl";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/confirmation", "/api/"] },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE_HOST,
  };
}
