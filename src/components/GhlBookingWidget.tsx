"use client";

import Script from "next/script";
import { site } from "@/data/site";
import { useGhlBookingConversion } from "@/lib/useGhlBookingConversion";

// Interim booking path while GHL_API_KEY is not set on Vercel: Bryce's real
// GoHighLevel "RV Park Consultation" calendar, embedded with GHL's standard
// widget code. form_embed.js resizes the iframe to its content.
const GHL_WIDGET_CALENDAR_ID = "IHvkKfoTtRpNgLY5uejX";

// The booking widget reads ?timezone= (alias ?tz=) when the value is on its
// IANA allowlist, and uses that instead of the browser zone. Without it, a
// UTC browser shows UTC. America/Los_Angeles is allowlisted, so slots render
// in Pacific. Contact timezone stays enabled inside the widget, so a visitor
// can still switch the dropdown. This does not change the GHL calendar.
const GHL_WIDGET_SRC =
  "https://api.leadconnectorhq.com/widget/booking/" +
  GHL_WIDGET_CALENDAR_ID +
  "?timezone=America%2FLos_Angeles";

const GHL_WIDGET_IFRAME_ID = GHL_WIDGET_CALENDAR_ID + "_interim";

export default function GhlBookingWidget() {
  useGhlBookingConversion(GHL_WIDGET_IFRAME_ID);
  return (
    <div>
      <iframe
        src={GHL_WIDGET_SRC}
        id={GHL_WIDGET_IFRAME_ID}
        title="RV Park Consultation booking calendar"
        scrolling="no"
        className="block w-full rounded-xl"
        style={{ border: "none", overflow: "hidden", minHeight: 700 }}
      />
      <Script src="https://link.msgsndr.com/js/form_embed.js" strategy="afterInteractive" />
      <p className="mt-4 text-center text-sm text-ink-dim">
        Prefer to book by phone? Call us at{" "}
        <a href={site.phoneHref} className="whitespace-nowrap text-accent underline">
          {site.phone}
        </a>{" "}
        and we&rsquo;ll book it for you.
      </p>
    </div>
  );
}
