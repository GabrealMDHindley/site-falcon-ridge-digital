// Public origin of this funnel. Hardcoded so robots, sitemap, canonical, OG,
// Twitter, and JSON-LD never pick up VERCEL_URL / a *.vercel.app host.
// Preview builds emit this same production origin (safer for SEO: a preview
// cannot become the indexed canonical, and the production host serves the
// same routes so OG/Twitter URLs still resolve). No env var is required.

export const SITE_URL = "https://book.falconridgedigital.com";

export function absoluteUrl(pathname: string = "/"): string {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

// Explicit so Next 16.3.5 does not rewrite file-based opengraph-image to VERCEL_URL
// on preview. Matches src/app/opengraph-image.tsx size, type, and alt.
export const SHARE_IMAGE = {
  url: absoluteUrl("/opengraph-image"),
  width: 1200,
  height: 630,
  alt: "Falcon Ridge Digital: more direct bookings for RV parks",
  type: "image/png",
} as const;
