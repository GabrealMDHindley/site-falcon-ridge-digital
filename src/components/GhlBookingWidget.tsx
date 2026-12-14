"use client";

import Script from "next/script";
import { site } from "@/data/site";

// Interim booking path while GHL_API_KEY is not set on Vercel: Bryce's real
// GoHighLevel "RV Park Consultation" calendar, embedded with GHL's standard
// widget code. form_embed.js resizes the iframe to its content.
const GHL_WIDGET_CALENDAR_ID = "IHvkKfoTtRpNgLY5uejX";

export default function GhlBookingWidget() {
  return (
    <div>
      <iframe
        src={"https://api.leadconnectorhq.com/widget/booking/" + GHL_WIDGET_CALENDAR_ID}
        id={GHL_WIDGET_CALENDAR_ID + "_interim"}
        title="RV Park Consultation booking calendar"
        scrolling="no"
        className="block w-full rounded-xl"
        style={{ border: "none", overflow: "hidden", minHeight: 700 }}
      />
      <Script src="https://link.msgsndr.com/js/form_embed.js" strategy="afterInteractive" />
      <p className="mt-4 text-center text-sm text-ink-dim">
        Prefer to book by phone? Call us at{" "}
        <a href={site.phoneHref} className="text-accent underline">
          {site.phone}
        </a>{" "}
        and we&rsquo;ll book it for you.
      </p>
    </div>
  );
}
