import type { Metadata } from "next";
import Hero from "@/components/Hero";
import { Problem, Offer, Steps, Proof, Faq } from "@/components/Sections";
import CtaButton from "@/components/CtaButton";
import Booking from "@/components/Booking";
import { site } from "@/data/site";
import { SHARE_IMAGE, SITE_URL } from "@/lib/siteUrl";

// Next 16.3.5 merges file-based opengraph-image onto this segment and
// overwrites layout openGraph.images unless this page sets images too.
// Child openGraph replaces the parent object, so url/siteName/type stay here.
export const metadata: Metadata = {
  openGraph: {
    url: SITE_URL,
    siteName: site.name,
    type: "website",
    images: [SHARE_IMAGE],
  },
  twitter: { images: [SHARE_IMAGE] },
};

// One page, one action. No loading screen, no menu, no other links: every
// button is "Book Your Free Strategy Call" and scrolls to the calendar (#book).
export default function Home() {
  return (
    <>
      <Hero />
      <Problem />
      <Offer />
      <Steps />
      <Proof />
      <Faq />
      <div className="flex justify-center border-b border-white/5 py-14">
        <CtaButton location="pre-calendar" />
      </div>
      <Booking />
    </>
  );
}
