import { createHash } from "node:crypto";

// Same origin as src/lib/siteUrl.ts. Literal here so this module can be
// unit-tested under Node ESM without extension-less relative imports.
const DEFAULT_SITE_ORIGIN = "https://book.falconridgedigital.com";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isEventId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 64 && UUID_RE.test(value);
}

// Graph API version from Meta's changelog (developers.facebook.com/docs/graph-api/changelog/versions/):
// v26.0 is the current Graph API as of this change (released 2026-07-29). CAPI is the
// /{pixel-id}/events edge on Graph, documented at
// developers.facebook.com/docs/marketing-api/conversions-api/using-the-api/
export const META_GRAPH_VERSION = "v26.0";
export const CAPI_EVENT_NAMES = ["Lead", "Schedule"] as const;
export type CapiEventName = (typeof CAPI_EVENT_NAMES)[number];

/** Only these keys may appear on CAPI user_data (Legal allowlist). */
export const CAPI_USER_DATA_KEYS = [
  "em",
  "ph",
  "fbp",
  "fbc",
  "client_ip_address",
  "client_user_agent",
] as const;

/** Only these keys may appear on each CAPI event object (Legal allowlist). */
export const CAPI_EVENT_KEYS = [
  "event_name",
  "event_time",
  "event_id",
  "event_source_url",
  "action_source",
  "user_data",
] as const;

const MAX_BODY_BYTES = 4096;
const FETCH_TIMEOUT_MS = 3000;
const THROTTLE_WINDOW_MS = 60_000;
const THROTTLE_MAX = 20;

const throttleHits = new Map<string, { count: number; resetAt: number }>();

export type CapiEnv = {
  token: string;
  pixelId: string;
  testEventCode: string;
  siteOrigin: string;
  nowMs: () => number;
  fetchImpl: typeof fetch;
};

export function getCapiEnv(): CapiEnv {
  return {
    token: process.env.META_CAPI_TOKEN?.trim() || "",
    pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || "",
    testEventCode: process.env.META_TEST_EVENT_CODE?.trim() || "",
    siteOrigin: DEFAULT_SITE_ORIGIN,
    nowMs: () => Date.now(),
    fetchImpl: fetch,
  };
}

export function resetCapiThrottle(): void {
  throttleHits.clear();
}

export function isAllowedCapiEvent(name: unknown): name is CapiEventName {
  return name === "Lead" || name === "Schedule";
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/** Meta CAPI em: trim, lowercase. Empty / invalid emails are dropped, not invented. */
export function normalizeEmail(raw: string): string | null {
  const em = raw.trim().toLowerCase();
  if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return null;
  return em;
}

/**
 * Meta CAPI ph: digits only, no letters/symbols, strip leading zeros, include
 * country code. US 10-digit numbers get a leading 1 (Meta's published example).
 */
export function normalizePhone(raw: string): string | null {
  let digits = raw.replace(/[^\d]/g, "").replace(/^0+/, "");
  if (!digits) return null;
  if (digits.length === 10) digits = "1" + digits;
  if (digits.length < 7 || digits.length > 15) return null;
  return digits;
}

export function hashEmail(raw: string): string | null {
  const em = normalizeEmail(raw);
  return em ? sha256Hex(em) : null;
}

export function hashPhone(raw: string): string | null {
  const ph = normalizePhone(raw);
  return ph ? sha256Hex(ph) : null;
}

export function cookieValue(header: string | null | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const cut = part.trim();
    const eq = cut.indexOf("=");
    if (eq === -1) continue;
    if (cut.slice(0, eq) === name) {
      const value = cut.slice(eq + 1).trim();
      return value || undefined;
    }
  }
  return undefined;
}

export function firstForwardedIp(xff: string | null | undefined): string | undefined {
  if (!xff) return undefined;
  const ip = xff.split(",")[0]?.trim();
  if (!ip || ip.length > 45) return undefined;
  if (/^[0-9.]+$/.test(ip) || /^[0-9a-fA-F:]+$/.test(ip)) return ip;
  return undefined;
}

export function fbcFromFbclid(fbclid: string, nowMs: number): string | undefined {
  const id = fbclid.trim();
  if (!id || id.length > 256 || /\s/.test(id)) return undefined;
  return `fb.1.${nowMs}.${id}`;
}

function safePixelId(id: string): string {
  return /^\d{5,20}$/.test(id) ? id : "";
}

export function isSameOrigin(origin: string | null, siteOrigin: string): boolean {
  if (!origin) return false;
  try {
    const got = new URL(origin);
    const site = new URL(siteOrigin);
    if (got.origin === site.origin) return true;
    // Local `next dev` so the route is usable without a production Origin.
    if (got.hostname === "localhost" || got.hostname === "127.0.0.1") {
      return got.protocol === "http:" || got.protocol === "https:";
    }
    return false;
  } catch {
    return false;
  }
}

function safeEventSourceUrl(raw: unknown, siteOrigin: string, requestOrigin: string): string {
  const fallback = siteOrigin.endsWith("/") ? siteOrigin : siteOrigin + "/";
  if (typeof raw !== "string" || !raw) return fallback;
  try {
    const url = new URL(raw);
    const site = new URL(siteOrigin);
    if (url.origin === site.origin) return url.toString();
    const req = new URL(requestOrigin);
    if (url.origin === req.origin && (req.hostname === "localhost" || req.hostname === "127.0.0.1")) {
      return url.toString();
    }
  } catch {
    // fall through
  }
  return fallback;
}

function throttled(ip: string, nowMs: number): boolean {
  const current = throttleHits.get(ip);
  if (!current || nowMs > current.resetAt) {
    throttleHits.set(ip, { count: 1, resetAt: nowMs + THROTTLE_WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > THROTTLE_MAX;
}

export type CapiUserInput = {
  email?: string;
  phone?: string;
  cookieHeader?: string | null;
  fbclid?: string;
  clientIp?: string | null;
  userAgent?: string | null;
};

export type CapiSendInput = CapiUserInput & {
  events: { event_name: CapiEventName; event_id: string }[];
  event_source_url: string;
};

export function buildUserData(input: CapiUserInput, nowMs: number): Record<string, unknown> {
  const userData: Record<string, unknown> = {};
  if (input.email) {
    const em = hashEmail(input.email);
    if (em) userData.em = [em];
  }
  if (input.phone) {
    const ph = hashPhone(input.phone);
    if (ph) userData.ph = [ph];
  }
  const fbp = cookieValue(input.cookieHeader, "_fbp");
  if (fbp) userData.fbp = fbp;
  const fbcCookie = cookieValue(input.cookieHeader, "_fbc");
  if (fbcCookie) userData.fbc = fbcCookie;
  else if (input.fbclid) {
    const built = fbcFromFbclid(input.fbclid, nowMs);
    if (built) userData.fbc = built;
  }
  const ip = firstForwardedIp(input.clientIp ?? null);
  if (ip) userData.client_ip_address = ip;
  const ua = input.userAgent?.trim();
  if (ua) userData.client_user_agent = ua.slice(0, 512);
  return userData;
}

export function buildGraphEvents(input: CapiSendInput, nowMs: number): Record<string, unknown>[] {
  const eventTime = Math.floor(nowMs / 1000);
  const userData = buildUserData(input, nowMs);
  return input.events
    .filter((e) => isAllowedCapiEvent(e.event_name) && isEventId(e.event_id))
    .map((e) => ({
      event_name: e.event_name,
      event_time: eventTime,
      event_id: e.event_id,
      event_source_url: input.event_source_url,
      action_source: "website",
      user_data: userData,
    }));
}

export type CapiSendResult = "noop" | "sent" | "failed";

/** Sends website CAPI events. Missing token or pixel → noop, no fetch, no logs. */
export async function sendCapiEvents(input: CapiSendInput, env: CapiEnv = getCapiEnv()): Promise<CapiSendResult> {
  const token = env.token;
  const pixelId = safePixelId(env.pixelId);
  if (!token || !pixelId) return "noop";

  const nowMs = env.nowMs();
  const data = buildGraphEvents(input, nowMs);
  if (data.length === 0) return "noop";

  const body: Record<string, unknown> = { data, access_token: token };
  if (env.testEventCode) body.test_event_code = env.testEventCode;

  try {
    const res = await env.fetchImpl(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pixelId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export function parseEventIds(
  body: Record<string, unknown>,
  fallback: () => string
): { lead: string; schedule: string } {
  let lead: string | undefined;
  let schedule: string | undefined;
  const raw = body.eventIds;
  if (raw && typeof raw === "object") {
    const rec = raw as Record<string, unknown>;
    if (isEventId(rec.lead)) lead = rec.lead;
    if (isEventId(rec.schedule)) schedule = rec.schedule;
  }
  return { lead: lead ?? fallback(), schedule: schedule ?? fallback() };
}

async function readLimitedBody(request: Request): Promise<string | "too_large" | "empty"> {
  const declared = Number(request.headers.get("content-length") || "0");
  if (declared > MAX_BODY_BYTES) return "too_large";
  const buf = await request.arrayBuffer();
  if (buf.byteLength > MAX_BODY_BYTES) return "too_large";
  if (buf.byteLength === 0) return "empty";
  return new TextDecoder().decode(buf);
}

type ParsedCapiBody = {
  events: { event_name: CapiEventName; event_id: string }[];
  event_source_url: unknown;
  fbclid?: string;
};

function parseCapiJson(text: string): ParsedCapiBody | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (!Array.isArray(rec.events) || rec.events.length === 0 || rec.events.length > 4) return null;
  const events: { event_name: CapiEventName; event_id: string }[] = [];
  for (const item of rec.events) {
    if (!item || typeof item !== "object") continue;
    const ev = item as Record<string, unknown>;
    if (!isAllowedCapiEvent(ev.event_name) || !isEventId(ev.event_id)) continue;
    events.push({ event_name: ev.event_name, event_id: ev.event_id });
  }
  if (events.length === 0) return null;
  const out: ParsedCapiBody = { events, event_source_url: rec.event_source_url };
  if (typeof rec.fbclid === "string") out.fbclid = rec.fbclid;
  return out;
}

function empty204(): Response {
  return new Response(null, { status: 204 });
}

/** HTTP wrapper for POST /api/capi. Never throws; never logs tokens or PII. */
export async function handleCapiRequest(request: Request, env: CapiEnv = getCapiEnv()): Promise<Response> {
  try {
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    }
    const origin = request.headers.get("origin");
    if (!isSameOrigin(origin, env.siteOrigin)) {
      return new Response(null, { status: 403 });
    }
    const ip = firstForwardedIp(request.headers.get("x-forwarded-for")) || "unknown";
    if (throttled(ip, env.nowMs())) {
      return new Response(null, { status: 429 });
    }
    const raw = await readLimitedBody(request);
    if (raw === "too_large") return new Response(null, { status: 413 });
    if (raw === "empty") return new Response(null, { status: 400 });
    const parsed = parseCapiJson(raw);
    if (!parsed) return new Response(null, { status: 400 });

    if (!env.token.trim() || !safePixelId(env.pixelId)) {
      return empty204();
    }

    await sendCapiEvents(
      {
        events: parsed.events,
        event_source_url: safeEventSourceUrl(parsed.event_source_url, env.siteOrigin, origin || env.siteOrigin),
        fbclid: parsed.fbclid,
        cookieHeader: request.headers.get("cookie"),
        clientIp: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
      env
    );
    return empty204();
  } catch {
    return empty204();
  }
}
