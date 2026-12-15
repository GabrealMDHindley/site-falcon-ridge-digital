import { isIP } from "node:net";

// Same origin as src/lib/siteUrl.ts. Literal here so this module can be
// unit-tested under Node ESM without extension-less relative imports.
const DEFAULT_SITE_ORIGIN = "https://book.falconridgedigital.com";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FBCLID_RE = /^[A-Za-z0-9_-]{1,500}$/;
const FBP_RE = /^fb\.1\.\d+\.\d+$/;
const FBC_RE = /^fb\.1\.\d+\.[A-Za-z0-9_-]{1,500}$/;
const TRACKING_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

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

/** Only these keys may appear on CAPI user_data (Legal: no em/ph). */
export const CAPI_USER_DATA_KEYS = ["fbp", "fbc", "client_ip_address", "client_user_agent"] as const;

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
const THROTTLE_WINDOW_MS = 10 * 60 * 1000;
const THROTTLE_MAX = 5;
const BOOKING_SEEN_TTL_MS = 60 * 60 * 1000;

const throttleHits = new Map<string, { count: number; resetAt: number }>();
const bookingSeen = new Map<string, number>();

export type CapiEnv = {
  token: string;
  pixelId: string;
  testEventCode: string;
  siteOrigin: string;
  nowMs: () => number;
  fetchImpl: typeof fetch;
  isProduction: boolean;
  log: (line: string) => void;
};

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
}

export function getCapiEnv(): CapiEnv {
  return {
    token: process.env.META_CAPI_TOKEN?.trim() || "",
    pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || "",
    testEventCode: process.env.META_TEST_EVENT_CODE?.trim() || "",
    siteOrigin: DEFAULT_SITE_ORIGIN,
    nowMs: () => Date.now(),
    fetchImpl: fetch,
    isProduction: isProductionRuntime(),
    log: (line: string) => {
      console.info(line);
    },
  };
}

export function resetCapiThrottle(): void {
  throttleHits.clear();
}

export function capiThrottleSize(): number {
  return throttleHits.size;
}

export function resetCapiBookingSeen(): void {
  bookingSeen.clear();
}

export function isAllowedCapiEvent(name: unknown): name is CapiEventName {
  return name === "Lead" || name === "Schedule";
}

export function isValidFbclid(value: string): boolean {
  return FBCLID_RE.test(value);
}

export function isValidFbp(value: string): boolean {
  return value.length <= 512 && FBP_RE.test(value);
}

export function isValidFbc(value: string): boolean {
  return value.length <= 1024 && FBC_RE.test(value);
}

/** HighLevel calendar / appointment ids we may log. Never used as PII. */
export function sanitizeTrackingId(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const id = value.trim();
  if (!TRACKING_ID_RE.test(id)) return undefined;
  return id.slice(0, 64);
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

const V4_MAPPED_RE = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i;

/** First hop of a forwarded header, with ::ffff: IPv4-mapped addresses normalised. */
export function normalizeClientIp(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  let ip = raw.split(",")[0]?.trim() ?? "";
  if (!ip) return undefined;
  const mapped = ip.match(V4_MAPPED_RE);
  if (mapped) ip = mapped[1];
  if (isIP(ip) === 0) return undefined;
  return ip;
}

export function firstForwardedIp(xff: string | null | undefined): string | undefined {
  return normalizeClientIp(xff);
}

export function clientIpFromHeaders(headers: { get(name: string): string | null }): string | undefined {
  return normalizeClientIp(headers.get("x-forwarded-for")) || normalizeClientIp(headers.get("x-real-ip"));
}

export function fbcFromFbclid(fbclid: string, nowMs: number): string | undefined {
  if (!isValidFbclid(fbclid)) return undefined;
  const fbc = `fb.1.${nowMs}.${fbclid}`;
  return isValidFbc(fbc) ? fbc : undefined;
}

function safePixelId(id: string): string {
  return /^\d{5,20}$/.test(id) ? id : "";
}

export function originAndPathname(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.origin + (url.pathname || "/");
  } catch {
    return null;
  }
}

export function isSameOrigin(origin: string | null, siteOrigin: string, isProduction = false): boolean {
  if (!origin) return false;
  try {
    const got = new URL(origin);
    const site = new URL(siteOrigin);
    if (got.origin === site.origin) return true;
    if (isProduction) return false;
    if (got.hostname === "localhost" || got.hostname === "127.0.0.1") {
      return got.protocol === "http:" || got.protocol === "https:";
    }
    return false;
  } catch {
    return false;
  }
}

export function safeEventSourceUrl(raw: unknown, siteOrigin: string, requestOrigin: string, isProduction: boolean): string {
  const fallback = originAndPathname(siteOrigin) || siteOrigin;
  if (typeof raw !== "string" || !raw) return fallback;
  const stripped = originAndPathname(raw);
  if (!stripped) return fallback;
  try {
    const url = new URL(stripped);
    const site = new URL(siteOrigin);
    if (url.origin === site.origin) return stripped;
    const req = new URL(requestOrigin);
    if (!isProduction && url.origin === req.origin && (req.hostname === "localhost" || req.hostname === "127.0.0.1")) {
      return stripped;
    }
  } catch {
    // fall through
  }
  return fallback;
}

function pruneThrottle(nowMs: number): void {
  for (const [ip, entry] of throttleHits) {
    if (nowMs > entry.resetAt) throttleHits.delete(ip);
  }
}

function throttled(ip: string, nowMs: number): boolean {
  pruneThrottle(nowMs);
  const current = throttleHits.get(ip);
  if (!current || nowMs > current.resetAt) {
    throttleHits.set(ip, { count: 1, resetAt: nowMs + THROTTLE_WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > THROTTLE_MAX;
}

function pruneBookingSeen(nowMs: number): void {
  for (const [key, expires] of bookingSeen) {
    if (nowMs > expires) bookingSeen.delete(key);
  }
}

function dedupeKeys(bookingId: string | undefined, pair: { lead: string; schedule: string }): string[] {
  const keys = [`eid:${pair.lead}`, `eid:${pair.schedule}`];
  if (bookingId) keys.push(`bid:${bookingId}`);
  return keys;
}

function alreadySent(keys: string[], nowMs: number): boolean {
  pruneBookingSeen(nowMs);
  return keys.some((key) => {
    const expires = bookingSeen.get(key);
    return Boolean(expires && nowMs <= expires);
  });
}

function markSent(keys: string[], nowMs: number): void {
  const expires = nowMs + BOOKING_SEEN_TTL_MS;
  for (const key of keys) bookingSeen.set(key, expires);
}

export type CapiUserInput = {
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
  const fbp = cookieValue(input.cookieHeader, "_fbp");
  if (fbp && isValidFbp(fbp)) userData.fbp = fbp;
  const fbcCookie = cookieValue(input.cookieHeader, "_fbc");
  if (fbcCookie && isValidFbc(fbcCookie)) userData.fbc = fbcCookie;
  else if (input.fbclid) {
    const built = fbcFromFbclid(input.fbclid, nowMs);
    if (built) userData.fbc = built;
  }
  const ip = normalizeClientIp(input.clientIp ?? null);
  if (ip) userData.client_ip_address = ip;
  const ua = input.userAgent?.trim();
  if (ua) userData.client_user_agent = ua.slice(0, 512);
  return userData;
}

export function buildGraphEvents(input: CapiSendInput, nowMs: number): Record<string, unknown>[] {
  const eventTime = Math.floor(nowMs / 1000);
  const userData = buildUserData(input, nowMs);
  const url = originAndPathname(input.event_source_url) || input.event_source_url;
  return input.events
    .filter((e) => isAllowedCapiEvent(e.event_name) && isEventId(e.event_id))
    .map((e) => ({
      event_name: e.event_name,
      event_time: eventTime,
      event_id: e.event_id,
      event_source_url: url,
      action_source: "website",
      user_data: userData,
    }));
}

export type CapiSendResult = "noop" | "sent" | "failed";

/** Sends website CAPI events. Missing token or pixel → noop, no fetch, no logs of PII. */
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

export function leadSchedulePair(
  events: { event_name: CapiEventName; event_id: string }[]
): { lead: string; schedule: string } | null {
  if (events.length !== 2) return null;
  const lead = events.find((e) => e.event_name === "Lead");
  const schedule = events.find((e) => e.event_name === "Schedule");
  if (!lead || !schedule) return null;
  if (lead.event_id === schedule.event_id) return null;
  if (!isEventId(lead.event_id) || !isEventId(schedule.event_id)) return null;
  return { lead: lead.event_id, schedule: schedule.event_id };
}

type ParsedCapiBody = {
  events: { event_name: CapiEventName; event_id: string }[];
  event_source_url: unknown;
  fbclid?: string;
  ghl_appointment_id?: string;
  calendar_id?: string;
};

const UUID_LOG = "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
/** One line, no PII. `none` means HighLevel did not send an appointment/event id. */
export const CAPI_LOG_RE = new RegExp(
  `^capi calendar_id=\\S+ ghl_appointment_id=\\S+ event_ids=${UUID_LOG},${UUID_LOG}$`,
  "i"
);

export function formatCapiLogLine(input: {
  calendarId?: string;
  ghlAppointmentId?: string;
  lead: string;
  schedule: string;
}): string {
  return `capi calendar_id=${input.calendarId || "none"} ghl_appointment_id=${input.ghlAppointmentId || "none"} event_ids=${input.lead},${input.schedule}`;
}

function parseCapiJson(text: string): ParsedCapiBody | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  if (!Array.isArray(rec.events) || rec.events.length !== 2) return null;
  const events: { event_name: CapiEventName; event_id: string }[] = [];
  for (const item of rec.events) {
    if (!item || typeof item !== "object") continue;
    const ev = item as Record<string, unknown>;
    if (!isAllowedCapiEvent(ev.event_name) || !isEventId(ev.event_id)) continue;
    events.push({ event_name: ev.event_name, event_id: ev.event_id });
  }
  if (!leadSchedulePair(events)) return null;
  const out: ParsedCapiBody = { events, event_source_url: rec.event_source_url };
  const fbclid = typeof rec.fbclid === "string" && isValidFbclid(rec.fbclid) ? rec.fbclid : undefined;
  if (fbclid) out.fbclid = fbclid;
  const ghlAppointmentId =
    sanitizeTrackingId(rec.ghl_appointment_id) || sanitizeTrackingId(rec.booking_id);
  if (ghlAppointmentId) out.ghl_appointment_id = ghlAppointmentId;
  const calendarId = sanitizeTrackingId(rec.calendar_id);
  if (calendarId) out.calendar_id = calendarId;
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
    if (!isSameOrigin(origin, env.siteOrigin, env.isProduction)) {
      return new Response(null, { status: 403 });
    }
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite !== null && fetchSite !== "same-origin") {
      return new Response(null, { status: 403 });
    }
    const ip = clientIpFromHeaders(request.headers) || "unknown";
    if (throttled(ip, env.nowMs())) {
      return new Response(null, { status: 429 });
    }
    const raw = await readLimitedBody(request);
    if (raw === "too_large") return new Response(null, { status: 413 });
    if (raw === "empty") return new Response(null, { status: 400 });
    const parsed = parseCapiJson(raw);
    if (!parsed) return new Response(null, { status: 400 });
    const pair = leadSchedulePair(parsed.events);
    if (!pair) return new Response(null, { status: 400 });

    const nowMs = env.nowMs();
    const keys = dedupeKeys(parsed.ghl_appointment_id, pair);
    if (alreadySent(keys, nowMs)) {
      return empty204();
    }

    if (!env.token.trim() || !safePixelId(env.pixelId)) {
      return empty204();
    }

    markSent(keys, nowMs);
    env.log(
      formatCapiLogLine({
        calendarId: parsed.calendar_id,
        ghlAppointmentId: parsed.ghl_appointment_id,
        lead: pair.lead,
        schedule: pair.schedule,
      })
    );

    const clientIp = clientIpFromHeaders(request.headers);
    await sendCapiEvents(
      {
        events: parsed.events,
        event_source_url: safeEventSourceUrl(
          parsed.event_source_url,
          env.siteOrigin,
          origin || env.siteOrigin,
          env.isProduction
        ),
        fbclid: parsed.fbclid,
        cookieHeader: request.headers.get("cookie"),
        clientIp,
        userAgent: request.headers.get("user-agent"),
      },
      env
    );
    return empty204();
  } catch {
    return empty204();
  }
}
