// HighLevel / LeadConnector booking-widget postMessage parser.
// The parent-page form_embed.js (link.msgsndr.com) does not emit a
// booking-complete event; the calendar iframe (api.leadconnectorhq.com) does.

export const GHL_BOOKING_COMPLETE = "msgsndr-booking-complete";
export const GHL_BOOKING_ORIGIN = "https://api.leadconnectorhq.com";
export const GHL_CAPI_SENT_PREFIX = "frd_ghl_sent_";

const TRACKING_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export function isGhlBookingOrigin(origin: string): boolean {
  return origin === GHL_BOOKING_ORIGIN;
}

export type BookingCompletePayload = {
  fingerprint?: string;
  calendarId?: string;
  appointmentId?: string;
  bookingId?: string;
  appointment_id?: string;
  booking_id?: string;
  eventId?: string;
  event_id?: string;
};

export function isBookingCompleteMessage(data: unknown): boolean {
  return Array.isArray(data) && data[0] === GHL_BOOKING_COMPLETE;
}

export function sanitizeTrackingId(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const id = value.trim();
  if (!TRACKING_ID_RE.test(id)) return undefined;
  return id.slice(0, 64);
}

/** Appointment/booking id from the payload, if HighLevel includes one. Not fingerprint. */
export function extractBookingId(data: unknown): string | undefined {
  if (!Array.isArray(data) || !data[1] || typeof data[1] !== "object") return undefined;
  const rec = data[1] as BookingCompletePayload;
  return (
    sanitizeTrackingId(rec.appointmentId) ||
    sanitizeTrackingId(rec.bookingId) ||
    sanitizeTrackingId(rec.appointment_id) ||
    sanitizeTrackingId(rec.booking_id) ||
    sanitizeTrackingId(rec.eventId) ||
    sanitizeTrackingId(rec.event_id)
  );
}

export function extractCalendarId(data: unknown): string | undefined {
  if (!Array.isArray(data) || !data[1] || typeof data[1] !== "object") return undefined;
  return sanitizeTrackingId((data[1] as BookingCompletePayload).calendarId);
}

export function originAndPathname(raw: string): string {
  try {
    const url = new URL(raw);
    return url.origin + (url.pathname || "/");
  } catch {
    return "";
  }
}

export type CapiBrowserPayload = {
  events: { event_name: "Lead" | "Schedule"; event_id: string }[];
  event_source_url: string;
  fbclid?: string;
  ghl_appointment_id?: string;
  calendar_id?: string;
};

export type GhlBookingHandlerOpts = {
  pixelAllowed: () => boolean;
  randomUUID: () => string;
  fireBrowserEvents: (ids: { leadId: string; schedId: string }) => void;
  sendCapi: (payload: CapiBrowserPayload) => void;
  expectedSource: () => MessageEventSource | null;
  seen?: Set<string>;
  eventSourceUrl?: () => string;
  fbclid?: () => string | undefined;
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
};

function sessionAlreadySent(storage: Pick<Storage, "getItem" | "setItem"> | null | undefined, id: string): boolean {
  if (!storage) return false;
  const key = GHL_CAPI_SENT_PREFIX + id;
  try {
    if (storage.getItem(key)) return true;
    storage.setItem(key, "1");
    return false;
  } catch {
    return false;
  }
}

export function createGhlBookingMessageHandler(opts: GhlBookingHandlerOpts) {
  const seen = opts.seen ?? new Set<string>();
  return function onGhlBookingMessage(event: MessageEvent): void {
    if (!isGhlBookingOrigin(event.origin)) return;
    const expected = opts.expectedSource();
    if (!expected || event.source !== expected) return;
    if (!isBookingCompleteMessage(event.data)) return;
    if (!opts.pixelAllowed()) return;

    const bookingId = extractBookingId(event.data);
    const calendarId = extractCalendarId(event.data);
    const dedupeKey = bookingId || GHL_BOOKING_COMPLETE;
    if (seen.has(dedupeKey)) return;
    if (bookingId && sessionAlreadySent(opts.storage, bookingId)) {
      seen.add(dedupeKey);
      return;
    }
    seen.add(dedupeKey);

    const leadId = opts.randomUUID();
    const schedId = opts.randomUUID();
    opts.fireBrowserEvents({ leadId, schedId });

    const payload: CapiBrowserPayload = {
      events: [
        { event_name: "Lead", event_id: leadId },
        { event_name: "Schedule", event_id: schedId },
      ],
      event_source_url: originAndPathname(opts.eventSourceUrl ? opts.eventSourceUrl() : ""),
    };
    const fbclid = opts.fbclid ? opts.fbclid() : undefined;
    if (fbclid) payload.fbclid = fbclid;
    if (bookingId) payload.ghl_appointment_id = bookingId;
    if (calendarId) payload.calendar_id = calendarId;
    opts.sendCapi(payload);
  };
}
