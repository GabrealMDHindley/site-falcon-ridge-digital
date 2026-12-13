// Public origin of this funnel. Hardcoded so robots, sitemap, canonical, OG,
// Twitter, and JSON-LD never pick up VERCEL_URL / a *.vercel.app host.
// Preview builds emit this same production origin (safer for SEO: a preview
// cannot become the indexed canonical, and the production host serves the
// same routes so OG/Twitter URLs still resolve). No env var is required.

export const SITE_URL = "https://book.falconridgedigital.com";
export const SITE_HOST = "book.falconridgedigital.com";

export function absoluteUrl(pathname: string = "/"): string {
  if (/^https?:\/\//i.test(pathname)) return pathname.replace(/\/+$/, "") || pathname;
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}
