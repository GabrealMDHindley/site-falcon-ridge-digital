import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createGhlBookingMessageHandler,
  extractBookingId,
  extractCalendarId,
  isBookingCompleteMessage,
  isGhlBookingOrigin,
  originAndPathname,
  type CapiBrowserPayload,
} from "../src/lib/ghl-booking-message.ts";

const IFRAME = { kind: "iframe" };
const COMPLETE = ["msgsndr-booking-complete", { fingerprint: "fp-1", calendarId: "cal-1" }];
const WITH_APPT = [
  "msgsndr-booking-complete",
  { fingerprint: "fp-1", calendarId: "cal-1", appointmentId: "appt-99" },
];

function msg(origin: string, data: unknown, source: unknown = IFRAME): MessageEvent {
  return { origin, data, source } as MessageEvent;
}

function handlerOpts(over: {
  pixelAllowed?: () => boolean;
  fireBrowserEvents?: (ids: { leadId: string; schedId: string }) => void;
  sendCapi?: (payload: CapiBrowserPayload) => void;
  expectedSource?: () => MessageEventSource | null;
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
} = {}) {
  let n = 0;
  return {
    pixelAllowed: over.pixelAllowed ?? (() => true),
    randomUUID: () => {
      n += 1;
      return n === 1 ? "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" : "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    },
    fireBrowserEvents:
      over.fireBrowserEvents ??
      ((_ids: { leadId: string; schedId: string }) => {
        /* default no-op */
      }),
    sendCapi: over.sendCapi ?? ((_payload: CapiBrowserPayload) => {
      /* default no-op */
    }),
    expectedSource: over.expectedSource ?? (() => IFRAME as unknown as MessageEventSource),
    eventSourceUrl: () => "https://book.falconridgedigital.com/?utm=fake",
    storage: over.storage === undefined ? null : over.storage,
  };
}

describe("LeadConnector origin and message shape", () => {
  it("allows only https://api.leadconnectorhq.com and rejects lookalikes", () => {
    assert.equal(isGhlBookingOrigin("https://api.leadconnectorhq.com"), true);
    assert.equal(isGhlBookingOrigin("https://link.msgsndr.com"), false);
    assert.equal(isGhlBookingOrigin("https://backend.leadconnectorhq.com"), false);
    assert.equal(isGhlBookingOrigin("http://api.leadconnectorhq.com"), false);
    assert.equal(isGhlBookingOrigin("https://leadconnectorhq.com.evil.com"), false);
    assert.equal(isGhlBookingOrigin("https://example.com"), false);
  });

  it("accepts only the booking-complete array shape", () => {
    assert.equal(isBookingCompleteMessage(COMPLETE), true);
    assert.equal(isBookingCompleteMessage(["msgsndr-booking-complete"]), true);
    assert.equal(isBookingCompleteMessage(["iframeLoaded"]), false);
    assert.equal(isBookingCompleteMessage(["set-sticky-contacts", "_ud", "{}"]), false);
    assert.equal(isBookingCompleteMessage({ type: "msgsndr-booking-complete" }), false);
  });

  it("extracts appointment/booking id, never fingerprint", () => {
    assert.equal(extractBookingId(WITH_APPT), "appt-99");
    assert.equal(extractBookingId(COMPLETE), undefined);
    assert.equal(extractCalendarId(COMPLETE), "cal-1");
    assert.equal(extractBookingId(["msgsndr-booking-complete", { fingerprint: "fp-1" }]), undefined);
    assert.equal(
      extractBookingId(["msgsndr-booking-complete", { eventId: "evt-42", fingerprint: "fp-1" }]),
      "evt-42"
    );
  });
});

describe("embed conversion handler", () => {
  it("fires Lead and Schedule once per booking, matching CAPI ids, origin+path URL, no em/ph", () => {
    const fbq: unknown[][] = [];
    const capi: CapiBrowserPayload[] = [];
    const handler = createGhlBookingMessageHandler(
      handlerOpts({
        fireBrowserEvents: ({ leadId, schedId }) => {
          fbq.push(["track", "Lead", {}, { eventID: leadId }]);
          fbq.push(["track", "Schedule", {}, { eventID: schedId }]);
        },
        sendCapi: (payload) => capi.push(payload),
      })
    );

    handler(msg("https://evil.example", COMPLETE));
    handler(msg("https://api.leadconnectorhq.com", ["iframeLoaded"]));
    handler(msg("https://api.leadconnectorhq.com", COMPLETE, { kind: "other-window" }));
    handler(msg("https://api.leadconnectorhq.com", COMPLETE));
    handler(msg("https://api.leadconnectorhq.com", COMPLETE));

    assert.deepEqual(fbq, [
      ["track", "Lead", {}, { eventID: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }],
      ["track", "Schedule", {}, { eventID: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" }],
    ]);
    assert.equal(capi.length, 1);
    assert.deepEqual(capi[0].events, [
      { event_name: "Lead", event_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" },
      { event_name: "Schedule", event_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" },
    ]);
    assert.equal(capi[0].event_source_url, "https://book.falconridgedigital.com/");
    assert.equal("email" in capi[0], false);
    assert.equal("phone" in capi[0], false);
    assert.equal(capi[0].calendar_id, "cal-1");
    assert.equal("ghl_appointment_id" in capi[0], false);
    assert.equal("booking_id" in capi[0], false);
    assert.equal(originAndPathname("https://book.falconridgedigital.com/?utm=fake"), "https://book.falconridgedigital.com/");
  });

  it("dedupes on appointment id across sessionStorage", () => {
    const capi: CapiBrowserPayload[] = [];
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    const first = createGhlBookingMessageHandler(
      handlerOpts({ sendCapi: (payload) => capi.push(payload), storage })
    );
    first(msg("https://api.leadconnectorhq.com", WITH_APPT));
    const second = createGhlBookingMessageHandler(
      handlerOpts({ sendCapi: (payload) => capi.push(payload), storage })
    );
    second(msg("https://api.leadconnectorhq.com", WITH_APPT));
    assert.equal(capi.length, 1);
    assert.equal(capi[0].ghl_appointment_id, "appt-99");
    assert.equal("booking_id" in capi[0], false);
  });

  it("does not fire when the pixel itself would not load", () => {
    const fbq: unknown[][] = [];
    const handler = createGhlBookingMessageHandler(
      handlerOpts({
        pixelAllowed: () => false,
        fireBrowserEvents: () => fbq.push(["fired"]),
        sendCapi: () => fbq.push(["capi"]),
      })
    );
    handler(msg("https://api.leadconnectorhq.com", COMPLETE));
    assert.deepEqual(fbq, []);
  });
});
