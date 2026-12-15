import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it, beforeEach } from "node:test";
import {
  CAPI_EVENT_KEYS,
  CAPI_USER_DATA_KEYS,
  META_GRAPH_VERSION,
  buildGraphEvents,
  buildUserData,
  fbcFromFbclid,
  handleCapiRequest,
  hashEmail,
  hashPhone,
  isAllowedCapiEvent,
  isSameOrigin,
  normalizeEmail,
  normalizePhone,
  parseEventIds,
  resetCapiThrottle,
  sendCapiEvents,
  sha256Hex,
  type CapiEnv,
} from "../src/lib/meta-capi.ts";

const SITE_URL = "https://book.falconridgedigital.com";

const PIXEL = "1445433837205699";
const LEAD_ID = "11111111-1111-4111-8111-111111111111";
const SCHED_ID = "22222222-2222-4222-8222-222222222222";

function testEnv(over: Partial<CapiEnv> = {}): CapiEnv {
  return {
    token: "",
    pixelId: PIXEL,
    testEventCode: "",
    siteOrigin: SITE_URL,
    nowMs: () => 1_700_000_000_000,
    fetchImpl: async () => {
      throw new Error("fetch should not be called");
    },
    ...over,
  };
}

function capiRequest(over: { origin?: string | null; method?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  const headers = new Headers(over.headers);
  if (over.origin !== null) headers.set("origin", over.origin ?? SITE_URL);
  headers.set("content-type", "application/json");
  const body = over.body === undefined
    ? JSON.stringify({
        events: [
          { event_name: "Lead", event_id: LEAD_ID },
          { event_name: "Schedule", event_id: SCHED_ID },
        ],
        event_source_url: SITE_URL + "/",
      })
    : typeof over.body === "string"
      ? over.body
      : JSON.stringify(over.body);
  return new Request("https://book.falconridgedigital.com/api/capi", {
    method: over.method ?? "POST",
    headers,
    body: over.method === "GET" ? undefined : body,
  });
}

beforeEach(() => {
  resetCapiThrottle();
});

describe("hashing and normalization", () => {
  it("normalizes and hashes email per Meta's published example", () => {
    assert.equal(normalizeEmail("  John_Smith@gmail.com "), "john_smith@gmail.com");
    assert.equal(hashEmail("John_Smith@gmail.com"), "62a14e44f765419d10fea99367361a727c12365e2520f32218d505ed9aa0f62f");
  });

  it("normalizes and hashes US phone per Meta's published example", () => {
    assert.equal(normalizePhone("(650)555-1212"), "16505551212");
    assert.equal(hashPhone("(650)555-1212"), "e323ec626319ca94ee8bff2e4c87cf613be6ea19919ed1364124e16807ab3176");
    assert.equal(sha256Hex("16505551212"), hashPhone("(650)555-1212"));
  });

  it("does not invent empty or invalid contact fields", () => {
    assert.equal(normalizeEmail(""), null);
    assert.equal(normalizeEmail("not-an-email"), null);
    assert.equal(hashPhone(""), null);
  });
});

describe("no-token 204 no-op", () => {
  it("returns 204 and does not fetch when META_CAPI_TOKEN is empty", async () => {
    let fetched = 0;
    const env = testEnv({
      token: "",
      fetchImpl: async () => {
        fetched += 1;
        return new Response(null, { status: 200 });
      },
    });
    const res = await handleCapiRequest(capiRequest(), env);
    assert.equal(res.status, 204);
    assert.equal(fetched, 0);
    assert.equal(await sendCapiEvents({ events: [{ event_name: "Lead", event_id: LEAD_ID }], event_source_url: SITE_URL }, env), "noop");
    assert.equal(fetched, 0);
  });

  it("returns 204 and does not fetch when the token is whitespace", async () => {
    let fetched = 0;
    const res = await handleCapiRequest(
      capiRequest(),
      testEnv({
        token: "   ",
        fetchImpl: async () => {
          fetched += 1;
          return new Response(null, { status: 200 });
        },
      })
    );
    assert.equal(res.status, 204);
    assert.equal(fetched, 0);
  });
});

describe("origin and event allowlist", () => {
  it("accepts the site origin and localhost, rejects others", () => {
    assert.equal(isSameOrigin(SITE_URL, SITE_URL), true);
    assert.equal(isSameOrigin("http://localhost:3000", SITE_URL), true);
    assert.equal(isSameOrigin("https://evil.example", SITE_URL), false);
    assert.equal(isSameOrigin(null, SITE_URL), false);
  });

  it("returns 403 for a cross-origin POST", async () => {
    const res = await handleCapiRequest(capiRequest({ origin: "https://evil.example" }), testEnv({ token: "tok" }));
    assert.equal(res.status, 403);
  });

  it("allowlists only Lead and Schedule", () => {
    assert.equal(isAllowedCapiEvent("Lead"), true);
    assert.equal(isAllowedCapiEvent("Schedule"), true);
    assert.equal(isAllowedCapiEvent("Purchase"), false);
    assert.equal(isAllowedCapiEvent("PageView"), false);
  });

  it("returns 400 when no allowlisted events are present", async () => {
    const res = await handleCapiRequest(
      capiRequest({
        body: { events: [{ event_name: "Purchase", event_id: LEAD_ID }], event_source_url: SITE_URL },
      }),
      testEnv({ token: "tok" })
    );
    assert.equal(res.status, 400);
  });
});

describe("dedupe ids", () => {
  it("keeps valid client event ids so Pixel and CAPI share them", () => {
    const ids = parseEventIds({ eventIds: { lead: LEAD_ID, schedule: SCHED_ID } }, randomUUID);
    assert.equal(ids.lead, LEAD_ID);
    assert.equal(ids.schedule, SCHED_ID);
    assert.equal(ids.lead, "11111111-1111-4111-8111-111111111111");
  });

  it("ignores invalid ids and fills UUID fallbacks", () => {
    const ids = parseEventIds({ eventIds: { lead: "not-a-uuid", schedule: 1 } }, () => LEAD_ID);
    assert.equal(ids.lead, LEAD_ID);
    assert.equal(ids.schedule, LEAD_ID);
  });
});

describe("Legal CAPI field allowlist", () => {
  it("user_data keys are exactly the Legal allowlist when all fields are present", () => {
    const userData = buildUserData(
      {
        email: "Jane@Example.com",
        phone: "(650)555-1212",
        cookieHeader: "_fbp=fb.1.1596403881668.1116446470; _fbc=fb.1.1554763741205.AbCd",
        clientIp: "192.0.2.10, 10.0.0.1",
        userAgent: "Mozilla/5.0 test",
      },
      1_700_000_000_000
    );
    assert.deepEqual(Object.keys(userData).sort(), [...CAPI_USER_DATA_KEYS].sort());
    assert.equal(Array.isArray(userData.em), true);
    assert.notEqual(String((userData.em as string[])[0]), "jane@example.com");
    assert.equal(((userData.em as string[])[0] as string).length, 64);
    assert.equal(userData.client_ip_address, "192.0.2.10");
    assert.equal("fn" in userData, false);
    assert.equal("ln" in userData, false);
    assert.equal("data_processing_options" in userData, false);
  });

  it("graph events expose only Legal event keys and hashed contact fields, never raw PII or free text", () => {
    const events = buildGraphEvents(
      {
        events: [
          { event_name: "Lead", event_id: LEAD_ID },
          { event_name: "Schedule", event_id: SCHED_ID },
        ],
        event_source_url: SITE_URL + "/",
        email: "park.owner@example.com",
        phone: "8019006025",
        cookieHeader: "_fbp=fb.1.1.1",
        fbclid: "ClickId_Example",
        clientIp: "2001:db8::1",
        userAgent: "ua",
      },
      1_700_000_000_000
    );
    assert.equal(events.length, 2);
    for (const event of events) {
      assert.deepEqual(Object.keys(event).sort(), [...CAPI_EVENT_KEYS].sort());
      assert.equal(event.action_source, "website");
      assert.equal("custom_data" in event, false);
      assert.equal("data_processing_options" in event, false);
      assert.equal("opt_out" in event, false);
      const dumped = JSON.stringify(event);
      assert.equal(dumped.includes("park.owner@example.com"), false);
      assert.equal(dumped.includes("8019006025"), false);
      assert.equal(dumped.includes("firstName"), false);
      assert.equal(dumped.includes("budget"), false);
    }
    assert.equal(events[0].event_name, "Lead");
    assert.equal(events[0].event_id, LEAD_ID);
    assert.equal(events[1].event_name, "Schedule");
    assert.equal(events[1].event_id, SCHED_ID);
  });

  it("builds fbc from fbclid when _fbc is absent", () => {
    assert.equal(fbcFromFbclid("IwAR2F4-dbP0l7", 1554763741205), "fb.1.1554763741205.IwAR2F4-dbP0l7");
  });

  it("HTTP /api/capi ignores raw email/phone in the body (embed path has none)", async () => {
    const captured: unknown[] = [];
    const env = testEnv({
      token: "tok",
      fetchImpl: async (_url, init) => {
        captured.push(JSON.parse(String(init && "body" in init ? init.body : "{}")));
        return new Response(null, { status: 200 });
      },
    });
    const res = await handleCapiRequest(
      capiRequest({
        body: {
          events: [{ event_name: "Lead", event_id: LEAD_ID }],
          event_source_url: SITE_URL + "/",
          email: "should.not@send.com",
          phone: "8015550100",
          firstName: "Ada",
          message: "secret notes",
        },
      }),
      env
    );
    assert.equal(res.status, 204);
    assert.equal(captured.length, 1);
    const body = captured[0] as { data: { user_data: Record<string, unknown> }[] };
    assert.equal("em" in body.data[0].user_data, false);
    assert.equal("ph" in body.data[0].user_data, false);
    assert.equal(JSON.stringify(body).includes("should.not@send.com"), false);
    assert.equal(JSON.stringify(body).includes("Ada"), false);
    assert.equal((captured[0] as { data: unknown[] }).data[0] && META_GRAPH_VERSION.includes("v26"), true);
  });
});
