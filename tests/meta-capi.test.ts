import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, it, beforeEach } from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  CAPI_EVENT_KEYS,
  CAPI_USER_DATA_KEYS,
  META_GRAPH_VERSION,
  buildGraphEvents,
  buildUserData,
  capiThrottleSize,
  fbcFromFbclid,
  handleCapiRequest,
  isAllowedCapiEvent,
  isSameOrigin,
  isValidFbc,
  isValidFbp,
  originAndPathname,
  parseEventIds,
  resetCapiBookingSeen,
  resetCapiThrottle,
  sendCapiEvents,
  type CapiEnv,
} from "../src/lib/meta-capi.ts";

const SITE_URL = "https://book.falconridgedigital.com";
const PIXEL = "1445433837205699";
const LEAD_ID = "11111111-1111-4111-8111-111111111111";
const SCHED_ID = "22222222-2222-4222-8222-222222222222";
const NOW = 1_700_000_000_000;

function pairBody(over: Record<string, unknown> = {}) {
  return {
    events: [
      { event_name: "Lead", event_id: LEAD_ID },
      { event_name: "Schedule", event_id: SCHED_ID },
    ],
    event_source_url: SITE_URL + "/",
    ...over,
  };
}

function testEnv(over: Partial<CapiEnv> = {}): CapiEnv {
  return {
    token: "",
    pixelId: PIXEL,
    testEventCode: "",
    siteOrigin: SITE_URL,
    nowMs: () => NOW,
    fetchImpl: async () => {
      throw new Error("fetch should not be called");
    },
    isProduction: false,
    log: () => {},
    ...over,
  };
}

function capiRequest(
  over: { origin?: string | null; method?: string; body?: unknown; headers?: Record<string, string> } = {}
) {
  const headers = new Headers(over.headers);
  if (over.origin !== null) headers.set("origin", over.origin ?? SITE_URL);
  headers.set("content-type", "application/json");
  const body =
    over.body === undefined
      ? JSON.stringify(pairBody())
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
  resetCapiBookingSeen();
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
    assert.equal(
      await sendCapiEvents({ events: [{ event_name: "Lead", event_id: LEAD_ID }], event_source_url: SITE_URL }, env),
      "noop"
    );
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

describe("origin, Sec-Fetch-Site, and event pair", () => {
  it("accepts the site origin and localhost only when not production", () => {
    assert.equal(isSameOrigin(SITE_URL, SITE_URL, false), true);
    assert.equal(isSameOrigin("http://localhost:3000", SITE_URL, false), true);
    assert.equal(isSameOrigin("http://localhost:3000", SITE_URL, true), false);
    assert.equal(isSameOrigin("https://evil.example", SITE_URL, false), false);
    assert.equal(isSameOrigin(null, SITE_URL, false), false);
  });

  it("returns 403 for a cross-origin POST", async () => {
    const res = await handleCapiRequest(capiRequest({ origin: "https://evil.example" }), testEnv({ token: "tok" }));
    assert.equal(res.status, 403);
  });

  it("returns 403 for localhost Origin in production", async () => {
    const res = await handleCapiRequest(
      capiRequest({ origin: "http://localhost:3000" }),
      testEnv({ token: "tok", isProduction: true })
    );
    assert.equal(res.status, 403);
  });

  it("rejects Sec-Fetch-Site when present and not same-origin", async () => {
    const cross = await handleCapiRequest(
      capiRequest({ headers: { "sec-fetch-site": "cross-site" } }),
      testEnv({ token: "tok" })
    );
    assert.equal(cross.status, 403);
    const none = await handleCapiRequest(capiRequest(), testEnv({ token: "tok" }));
    assert.equal(none.status, 204);
    const same = await handleCapiRequest(
      capiRequest({ headers: { "sec-fetch-site": "same-origin" } }),
      testEnv({ token: "tok" })
    );
    assert.equal(same.status, 204);
  });

  it("allowlists only Lead and Schedule", () => {
    assert.equal(isAllowedCapiEvent("Lead"), true);
    assert.equal(isAllowedCapiEvent("Schedule"), true);
    assert.equal(isAllowedCapiEvent("Purchase"), false);
    assert.equal(isAllowedCapiEvent("PageView"), false);
  });

  it("returns 400 unless the body is exactly one Lead and one Schedule with distinct UUIDs", async () => {
    const env = testEnv({ token: "tok" });
    const onlyLead = await handleCapiRequest(
      capiRequest({
        body: { events: [{ event_name: "Lead", event_id: LEAD_ID }], event_source_url: SITE_URL },
      }),
      env
    );
    assert.equal(onlyLead.status, 400);
    const duplicateIds = await handleCapiRequest(
      capiRequest({
        body: {
          events: [
            { event_name: "Lead", event_id: LEAD_ID },
            { event_name: "Schedule", event_id: LEAD_ID },
          ],
          event_source_url: SITE_URL,
        },
      }),
      env
    );
    assert.equal(duplicateIds.status, 400);
    const three = await handleCapiRequest(
      capiRequest({
        body: {
          events: [
            { event_name: "Lead", event_id: LEAD_ID },
            { event_name: "Schedule", event_id: SCHED_ID },
            { event_name: "Lead", event_id: "33333333-3333-4333-8333-333333333333" },
          ],
          event_source_url: SITE_URL,
        },
      }),
      env
    );
    assert.equal(three.status, 400);
  });
});

describe("throttle and booking dedupe", () => {
  it("allows 5 requests per IP per 10 minutes, then 429, and prunes after the window", async () => {
    let now = NOW;
    const env = testEnv({ token: "tok", nowMs: () => now });
    const headers = { "x-forwarded-for": "192.0.2.50" };
    for (let i = 0; i < 5; i += 1) {
      const res = await handleCapiRequest(capiRequest({ headers }), env);
      assert.equal(res.status, 204);
    }
    const blocked = await handleCapiRequest(capiRequest({ headers }), env);
    assert.equal(blocked.status, 429);
    assert.equal(capiThrottleSize() >= 1, true);
    now = NOW + 10 * 60 * 1000 + 1;
    const afterWindow = await handleCapiRequest(capiRequest({ headers }), env);
    assert.equal(afterWindow.status, 204);
  });

  it("returns 204 without a second Graph call for a repeated booking_id", async () => {
    let fetched = 0;
    const env = testEnv({
      token: "tok",
      fetchImpl: async () => {
        fetched += 1;
        return new Response(null, { status: 200 });
      },
    });
    const body = pairBody({ booking_id: "appt_abc-1" });
    const first = await handleCapiRequest(capiRequest({ body }), env);
    const second = await handleCapiRequest(capiRequest({ body }), env);
    assert.equal(first.status, 204);
    assert.equal(second.status, 204);
    assert.equal(fetched, 1);
  });
});

describe("dedupe ids", () => {
  it("keeps valid client event ids so Pixel and CAPI share them", () => {
    const ids = parseEventIds({ eventIds: { lead: LEAD_ID, schedule: SCHED_ID } }, randomUUID);
    assert.equal(ids.lead, LEAD_ID);
    assert.equal(ids.schedule, SCHED_ID);
  });

  it("ignores invalid ids and fills UUID fallbacks", () => {
    const ids = parseEventIds({ eventIds: { lead: "not-a-uuid", schedule: 1 } }, () => LEAD_ID);
    assert.equal(ids.lead, LEAD_ID);
    assert.equal(ids.schedule, LEAD_ID);
  });
});

describe("Legal CAPI field allowlist", () => {
  it("user_data keys are exactly fbp, fbc, client_ip_address and client_user_agent; em and ph are absent", () => {
    const userData = buildUserData(
      {
        cookieHeader: "_fbp=fb.1.1596403881668.1116446470; _fbc=fb.1.1554763741205.AbCd",
        clientIp: "192.0.2.10, 10.0.0.1",
        userAgent: "Mozilla/5.0 test",
      },
      NOW
    );
    assert.deepEqual(Object.keys(userData).sort(), [...CAPI_USER_DATA_KEYS].sort());
    assert.deepEqual([...CAPI_USER_DATA_KEYS].sort(), [
      "client_ip_address",
      "client_user_agent",
      "fbc",
      "fbp",
    ]);
    assert.equal("em" in userData, false);
    assert.equal("ph" in userData, false);
    assert.equal(userData.client_ip_address, "192.0.2.10");
    assert.equal("fn" in userData, false);
    assert.equal("ln" in userData, false);
    assert.equal("data_processing_options" in userData, false);
  });

  it("graph events never include em, ph, raw PII, or unused hashing", () => {
    const events = buildGraphEvents(
      {
        events: [
          { event_name: "Lead", event_id: LEAD_ID },
          { event_name: "Schedule", event_id: SCHED_ID },
        ],
        event_source_url: SITE_URL + "/?utm=drop",
        cookieHeader: "_fbp=fb.1.1.1",
        fbclid: "ClickId_Example",
        clientIp: "2001:db8::1",
        userAgent: "ua",
      },
      NOW
    );
    assert.equal(events.length, 2);
    for (const event of events) {
      assert.deepEqual(Object.keys(event).sort(), [...CAPI_EVENT_KEYS].sort());
      assert.equal(event.action_source, "website");
      assert.equal("custom_data" in event, false);
      const userData = event.user_data as Record<string, unknown>;
      assert.equal("em" in userData, false);
      assert.equal("ph" in userData, false);
      assert.equal(event.event_source_url, SITE_URL + "/");
      const dumped = JSON.stringify(event);
      assert.equal(dumped.includes("park.owner@example.com"), false);
      assert.equal(dumped.includes("8019006025"), false);
      assert.equal(dumped.includes("utm=drop"), false);
    }
  });

  it("builds fbc from fbclid when _fbc is absent, and rejects malformed cookies", () => {
    assert.equal(fbcFromFbclid("IwAR2F4-dbP0l7", 1554763741205), "fb.1.1554763741205.IwAR2F4-dbP0l7");
    assert.equal(isValidFbp("fb.1.1596403881668.1116446470"), true);
    assert.equal(isValidFbp("not-an-fbp"), false);
    assert.equal(isValidFbc("fb.1.1554763741205.AbCd"), true);
    assert.equal(isValidFbc("fb.1.bad"), false);
    const userData = buildUserData({ cookieHeader: "_fbp=garbage; _fbc=also-bad" }, NOW);
    assert.equal("fbp" in userData, false);
    assert.equal("fbc" in userData, false);
  });

  it("HTTP /api/capi ignores raw email/phone in the body and never sends em/ph", async () => {
    const captured: unknown[] = [];
    const logs: string[] = [];
    const env = testEnv({
      token: "tok",
      log: (line) => logs.push(line),
      fetchImpl: async (_url, init) => {
        captured.push(JSON.parse(String(init && "body" in init ? init.body : "{}")));
        return new Response(null, { status: 200 });
      },
    });
    const res = await handleCapiRequest(
      capiRequest({
        body: {
          ...pairBody({
            email: "should.not@send.com",
            phone: "8015550100",
            firstName: "Ada",
            message: "secret notes",
            booking_id: "book-99",
            calendar_id: "cal-99",
            event_source_url: SITE_URL + "/book?utm=x#hash",
          }),
        },
      }),
      env
    );
    assert.equal(res.status, 204);
    assert.equal(captured.length, 1);
    const body = captured[0] as { data: { user_data: Record<string, unknown>; event_source_url: string }[] };
    assert.equal("em" in body.data[0].user_data, false);
    assert.equal("ph" in body.data[0].user_data, false);
    assert.equal(JSON.stringify(body).includes("should.not@send.com"), false);
    assert.equal(JSON.stringify(body).includes("Ada"), false);
    assert.equal(body.data[0].event_source_url, SITE_URL + "/book");
    assert.equal(META_GRAPH_VERSION.includes("v26"), true);
    assert.equal(logs.some((line) => line.includes("booking_id=book-99") && !line.includes("should.not")), true);
  });

  it("/api/book does not pass email or phone into CAPI", () => {
    const src = readFileSync(
      path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/app/api/book/route.ts"),
      "utf8"
    );
    assert.equal(/email:\s*lead\.email/.test(src), false);
    assert.equal(/phone:\s*lead\.phone/.test(src), false);
    assert.equal(src.includes("after("), true);
    assert.equal(src.includes("sendCapiEvents"), true);
  });

  it("does not keep unused hashing helpers", () => {
    const src = readFileSync(
      path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/lib/meta-capi.ts"),
      "utf8"
    );
    assert.equal(src.includes("createHash"), false);
    assert.equal(src.includes("hashEmail"), false);
    assert.equal(src.includes("hashPhone"), false);
    assert.equal(src.includes("sha256"), false);
    assert.equal(src.includes("normalizeEmail"), false);
    assert.equal(src.includes("normalizePhone"), false);
  });
});

describe("event_source_url", () => {
  it("keeps origin and pathname only", () => {
    assert.equal(originAndPathname("https://book.falconridgedigital.com/?utm=x#h"), SITE_URL + "/");
    assert.equal(originAndPathname("not a url"), null);
  });
});
