import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/siteUrl";

// One page. /confirmation is deliberately excluded (noindex, cookie-gated).
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: absoluteUrl("/"), lastModified: new Date() }];
}
