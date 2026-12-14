import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/siteUrl";

// Public pages only. /confirmation is deliberately excluded (noindex, cookie-gated).
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: absoluteUrl("/"), lastModified },
    { url: absoluteUrl("/privacy"), lastModified },
  ];
}
