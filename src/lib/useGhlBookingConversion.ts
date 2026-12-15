"use client";

import { useEffect } from "react";
import { analyticsIds } from "./analytics";
import { createGhlBookingMessageHandler } from "./ghl-booking-message";

function pageFbclid(): string | undefined {
  try {
    return new URLSearchParams(window.location.search).get("fbclid") || undefined;
  } catch {
    return undefined;
  }
}

function postCapi(body: unknown): void {
  try {
    void fetch("/api/capi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {
      // Browser events already fired; CAPI must never break booking.
    });
  } catch {
    // ignore
  }
}

/**
 * Listens for a confirmed HighLevel booking in the embed iframe and fires
 * Meta Lead + Schedule once, with matching CAPI event_ids.
 *
 * Both events: Ads asked for Schedule as the booking conversion. Lead is the
 * event the built-in calendar already fires on a successful book; without it,
 * embed bookings would disappear from any campaign optimizing on Lead.
 *
 * Gated the same way the pixel is: NEXT_PUBLIC_META_PIXEL_ID must be set.
 * fbq is called only when the pixel snippet actually created window.fbq.
 * Messages are accepted only from the booking iframe (origin + source).
 */
export function useGhlBookingConversion(iframeId: string): void {
  useEffect(() => {
    if (!analyticsIds.metaPixel) return;

    const handler = createGhlBookingMessageHandler({
      pixelAllowed: () => Boolean(analyticsIds.metaPixel),
      randomUUID: () => crypto.randomUUID(),
      fireBrowserEvents: ({ leadId, schedId }) => {
        try {
          if (typeof window.fbq !== "function") return;
          window.fbq("track", "Lead", {}, { eventID: leadId });
          window.fbq("track", "Schedule", {}, { eventID: schedId });
        } catch {
          // Tracking must never break the page.
        }
      },
      sendCapi: postCapi,
      expectedSource: () => {
        const iframe = document.getElementById(iframeId);
        return iframe instanceof HTMLIFrameElement ? iframe.contentWindow : null;
      },
      eventSourceUrl: () => window.location.origin + window.location.pathname,
      fbclid: pageFbclid,
      storage: typeof sessionStorage === "undefined" ? null : sessionStorage,
    });

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [iframeId]);
}
