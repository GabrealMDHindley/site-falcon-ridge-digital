// HighLevel / LeadConnector booking-widget postMessage parser.
// The parent-page form_embed.js (link.msgsndr.com) does not emit a
// booking-complete event; the calendar iframe does, after a confirmed book.

export const GHL_BOOKING_COMPLETE = "msgsndr-booking-complete";

// Roots (and every subdomain) observed or documented as HighLevel widget hosts.
// See REVIEW-NOTES.md for sources. Lookalikes such as leadconnectorhq.com.evil.com
// are rejected: the hostname must equal the root or end with "." + root.
export const GHL_ROOT_DOMAINS = ["leadconnectorhq.com", "msgsndr.com", "gohighlevel.com"] as const;

export function isLeadConnectorOrigin(origin: string): boolean {
  let host = "";
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:") return false;
    host = url.hostname.toLowerCase();
  } catch {
    return false;
  }
  for (const root of GHL_ROOT_DOMAINS) {
    if (host === root || host.endsWith("." + root)) return true;
  }
  return false;
}

export type BookingCompletePayload = { fingerprint?: string; calendarId?: string };

export function isBookingCompleteMessage(data: unknown): boolean {
  return Array.isArray(data) && data[0] === GHL_BOOKING_COMPLETE;
}

export function bookingCompleteDedupeKey(data: unknown): string {
  if (!Array.isArray(data)) return GHL_BOOKING_COMPLETE;
  const payload = data[1];
  if (payload && typeof payload === "object") {
    const rec = payload as BookingCompletePayload;
    if (typeof rec.fingerprint === "string" && rec.fingerprint) return rec.fingerprint;
    if (typeof rec.calendarId === "string" && rec.calendarId) {
      return GHL_BOOKING_COMPLETE + ":" + rec.calendarId;
    }
  }
  return GHL_BOOKING_COMPLETE;
}

export type CapiBrowserPayload = {
  events: { event_name: "Lead" | "Schedule"; event_id: string }[];
  event_source_url: string;
  fbclid?: string;
};

export type GhlBookingHandlerOpts = {
  pixelAllowed: () => boolean;
  randomUUID: () => string;
  fireBrowserEvents: (ids: { leadId: string; schedId: string }) => void;
  sendCapi: (payload: CapiBrowserPayload) => void;
  seen?: Set<string>;
  eventSourceUrl?: () => string;
  fbclid?: () => string | undefined;
};

export function createGhlBookingMessageHandler(opts: GhlBookingHandlerOpts) {
  const seen = opts.seen ?? new Set<string>();
  return function onGhlBookingMessage(event: MessageEvent): void {
    if (!isLeadConnectorOrigin(event.origin)) return;
    if (!isBookingCompleteMessage(event.data)) return;
    if (!opts.pixelAllowed()) return;
    const key = bookingCompleteDedupeKey(event.data);
    if (seen.has(key)) return;
    seen.add(key);

    const leadId = opts.randomUUID();
    const schedId = opts.randomUUID();
    opts.fireBrowserEvents({ leadId, schedId });

    const payload: CapiBrowserPayload = {
      events: [
        { event_name: "Lead", event_id: leadId },
        { event_name: "Schedule", event_id: schedId },
      ],
      event_source_url: opts.eventSourceUrl ? opts.eventSourceUrl() : "",
    };
    const fbclid = opts.fbclid ? opts.fbclid() : undefined;
    if (fbclid) payload.fbclid = fbclid;
    opts.sendCapi(payload);
  };
}
