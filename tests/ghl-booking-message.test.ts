import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createGhlBookingMessageHandler,
  isBookingCompleteMessage,
  isLeadConnectorOrigin,
  type CapiBrowserPayload,
} from "../src/lib/ghl-booking-message.ts";

const COMPLETE = ["msgsndr-booking-complete", { fingerprint: "fp-1", calendarId: "cal-1" }];

describe("LeadConnector origins and message shape", () => {
  it("allows HighLevel / LeadConnector https hosts and rejects lookalikes", () => {
    assert.equal(isLeadConnectorOrigin("https://api.leadconnectorhq.com"), true);
    assert.equal(isLeadConnectorOrigin("https://link.msgsndr.com"), true);
    assert.equal(isLeadConnectorOrigin("https://backend.leadconnectorhq.com"), true);
    assert.equal(isLeadConnectorOrigin("https://www.gohighlevel.com"), true);
    assert.equal(isLeadConnectorOrigin("http://api.leadconnectorhq.com"), false);
    assert.equal(isLeadConnectorOrigin("https://leadconnectorhq.com.evil.com"), false);
    assert.equal(isLeadConnectorOrigin("https://evil-leadconnectorhq.com"), false);
    assert.equal(isLeadConnectorOrigin("https://example.com"), false);
  });

  it("accepts only the booking-complete array shape", () => {
    assert.equal(isBookingCompleteMessage(COMPLETE), true);
    assert.equal(isBookingCompleteMessage(["msgsndr-booking-complete"]), true);
    assert.equal(isBookingCompleteMessage(["iframeLoaded"]), false);
    assert.equal(isBookingCompleteMessage(["set-sticky-contacts", "_ud", "{}"]), false);
    assert.equal(isBookingCompleteMessage({ type: "msgsndr-booking-complete" }), false);
    assert.equal(isBookingCompleteMessage("msgsndr-booking-complete"), false);
  });
});

describe("embed conversion handler", () => {
  it("fires Lead and Schedule once per booking, with matching CAPI event ids, and ignores other messages", () => {
    const fbq: unknown[][] = [];
    const capi: CapiBrowserPayload[] = [];
    let n = 0;
    const handler = createGhlBookingMessageHandler({
      pixelAllowed: () => true,
      randomUUID: () => {
        n += 1;
        return n === 1 ? "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" : "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
      },
      fireBrowserEvents: ({ leadId, schedId }) => {
        fbq.push(["track", "Lead", {}, { eventID: leadId }]);
        fbq.push(["track", "Schedule", {}, { eventID: schedId }]);
      },
      sendCapi: (payload) => capi.push(payload),
      eventSourceUrl: () => "https://book.falconridgedigital.com/",
    });

    handler({ origin: "https://evil.example", data: COMPLETE } as MessageEvent);
    handler({ origin: "https://api.leadconnectorhq.com", data: ["iframeLoaded"] } as MessageEvent);
    handler({ origin: "https://api.leadconnectorhq.com", data: COMPLETE } as MessageEvent);
    handler({ origin: "https://api.leadconnectorhq.com", data: COMPLETE } as MessageEvent);

    assert.deepEqual(fbq, [
      ["track", "Lead", {}, { eventID: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }],
      ["track", "Schedule", {}, { eventID: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" }],
    ]);
    assert.equal(capi.length, 1);
    assert.deepEqual(capi[0].events, [
      { event_name: "Lead", event_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" },
      { event_name: "Schedule", event_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" },
    ]);
    assert.equal("email" in capi[0], false);
    assert.equal("phone" in capi[0], false);
  });

  it("does not fire when the pixel itself would not load", () => {
    const fbq: unknown[][] = [];
    const handler = createGhlBookingMessageHandler({
      pixelAllowed: () => false,
      randomUUID: () => "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      fireBrowserEvents: () => fbq.push(["fired"]),
      sendCapi: () => fbq.push(["capi"]),
    });
    handler({ origin: "https://api.leadconnectorhq.com", data: COMPLETE } as MessageEvent);
    assert.deepEqual(fbq, []);
  });
});
