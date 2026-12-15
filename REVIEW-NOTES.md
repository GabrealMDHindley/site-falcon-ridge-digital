# FIR-59 conversion tracking — review notes

Branch: `cursor/falcon-conversion-tracking`. No PR, no deploy, no env var changes.

## Files changed

- `src/lib/meta-capi.ts` — Graph payload builder and `/api/capi` handler (no em/ph hashing)
- `src/lib/ghl-booking-message.ts` — exact origin + iframe `source` + once-per-booking handler
- `src/lib/useGhlBookingConversion.ts` — client hook used by the HighLevel embed
- `src/lib/meta-events.ts` — shared `event_id` UUID helpers / sessionStorage keys
- `src/lib/track.ts` — Pixel `eventID` option so browser and CAPI dedupe
- `src/app/api/capi/route.ts` — POST `/api/capi`
- `src/app/api/book/route.ts` — after a successful book, `after()` CAPI Lead + Schedule (no email/phone)
- `src/components/GhlBookingWidget.tsx` — mounts the listener against the calendar iframe
- `src/components/BookingForm.tsx` — generates event ids, sends them with `/api/book`, fires Pixel Lead with `eventID`
- `src/components/BookedTracker.tsx` — Pixel Schedule with the stored `eventID`
- `src/app/privacy/page.tsx` — Section 6 sub-part “Meta Pixel and Conversions API”; Meta share entry; consent intro
- `tests/meta-capi.test.ts`, `tests/ghl-booking-message.test.ts`, `tests/privacy-copy.test.ts`, `tests/headless-ghl-booking.mjs`
- `REVIEW-NOTES.md` (this file)

Not touched: `next.config.ts`, `package.json`, Vercel config, visible CTA copy, consent checkbox UI (the built-in form still has no TCPA checkbox), styles, `/confirmation` redirect to `/#book`.

## Consent / gating

There is still **no cookie banner** and **no Limited Data Use flags** (Legal: do not add them).

The Pixel loads only when `NEXT_PUBLIC_META_PIXEL_ID` is set (`Analytics.tsx` → `analyticsIds.metaPixel`). New browser events use the same gate:

- Embed: `useGhlBookingConversion` returns immediately if the pixel id is unset; `fbq` is called only if `window.fbq` exists.
- Built-in form: `track()` already no-ops Meta when the pixel id is unset or `fbq` is absent.
- CAPI: `sendCapiEvents` / `handleCapiRequest` no-op with **204** and **no fetch, no logs** when `META_CAPI_TOKEN` is missing/empty (or the pixel id is missing).

`CUSTOM_AUDIENCES_APPROVED` remains a privacy-page flag only. It does not gate Pixel or CAPI events.

The `frd_booked` cookie is **not** set on the embed path. It is httpOnly, set only by `/api/book`, and exists to gate `/confirmation`. Embed bookings never reach `/confirmation` (`/#book` redirect is deliberate). Cookie semantics are unchanged.

## Message origins and shape

The live calendar iframe is `https://api.leadconnectorhq.com/widget/booking/…`. The parent helper is `https://link.msgsndr.com/js/form_embed.js`.

**Origin allowed:** exactly `https://api.leadconnectorhq.com`. Other LeadConnector / msgsndr / GHL hosts are rejected. `event.source` must be the booking iframe’s `contentWindow`.

**Booking-complete shape** (array, first element exact):

```js
["msgsndr-booking-complete", { fingerprint: "…", calendarId: "…" }]
```

`form_embed.js` does **not** emit this event. The calendar iframe posts `msgsndr-booking-complete` after a confirmed book.

Dedupe: appointment/booking id when present (in-memory + sessionStorage); otherwise once per page load. Fingerprint is never used as an id and never logged.

## Why both Lead and Schedule

Ads asked for **Schedule** as the booking conversion. **Lead** is what the built-in calendar already fires on a successful book (`BookingForm` → `track("lead")`). Without Lead on the embed path, embed bookings would vanish from any campaign optimizing on Lead. Same `event_id`s go to Pixel and CAPI so Meta can dedupe.

`/api/capi` accepts **exactly one Lead and one Schedule** with distinct UUID `event_id`s. Origin must match the site (localhost only when not production). If `Sec-Fetch-Site` is present it must be `same-origin`. Rate limit: 5 requests per IP per 10 minutes (map pruned). IPs are validated with `isIP` (`::ffff:` mapped addresses normalised; `x-real-ip` if `x-forwarded-for` is missing/invalid). `event_source_url` is origin + pathname only. Server dedupe keys on `booking_id` when present **and** on the Lead/Schedule `event_id`s, so a replay with a different or missing booking id does not send again.

`/api/book` schedules CAPI with `after(() => sendCapiEvents(...).then(() => undefined, () => undefined))` so the platform waits for the Graph call.

## What is sent to Meta (Legal)

CAPI sends **only** Lead and Schedule, and **only** after a form submit (`/api/book`, in `after()`) or a confirmed embed booking (`msgsndr-booking-complete`). Pixel PageView is unchanged from the existing loader.

Each CAPI event has only:

| Field | Notes |
| --- | --- |
| `event_name` | `Lead` or `Schedule` |
| `event_time` | unix seconds |
| `event_source_url` | origin + pathname |
| `action_source` | `website` |
| `event_id` | UUID shared with the Pixel |
| `user_data.client_ip_address` | first `x-forwarded-for` hop |
| `user_data.client_user_agent` | request UA |
| `user_data.fbp` / `fbc` | `_fbp` / `_fbc` cookies; `fbc` from `fbclid` only if `_fbc` is missing |

**Never sent:** `user_data.em` / `ph`, hashed or raw email/phone, names, free text, messages, budget, park fields, Limited Data Use flags. Hashing helpers were removed. Graph version: **v26.0**.

Logs only when a Graph send is actually attempted: `capi calendar_id=<id|none> ghl_appointment_id=<id|none> event_ids=<lead>,<schedule>`. `event_ids` are the Pixel/CAPI UUIDs. `ghl_appointment_id` is log-only (never sent to Meta) and is `none` when HighLevel's postMessage has no appointment/event id (the live widget typically sends only `{ fingerprint, calendarId }`). Never fingerprint, email, phone, cookies, IP, user-agent, or tokens. No log when `META_CAPI_TOKEN` is unset.

`track()` passes `eventID` only to the Pixel `fbq` options object (for CAPI dedupe). It is stripped from GTM `dataLayer` and GA4 `gtag` params.

Privacy Section 6 sub-part “Meta Pixel and Conversions API” describes Pixel + CAPI without email, phone, or hashing. Section 4 still says we never upload phone numbers to Meta.

## Captain / ops

1. **`META_CAPI_TOKEN`** — Conversions API access token for pixel `1445433837205699`. Until it is set in Vercel, `/api/capi` and `/api/book` CAPI calls are a silent 204/no-op. Pixel Lead/Schedule on the embed still fire in the browser when the public pixel id is set.
2. Optional **`META_TEST_EVENT_CODE`** — forwarded as `test_event_code` when set. Leave unset in production.
3. **HighLevel API settings** (`GHL_API_KEY`, `GHL_LOCATION_ID`, `GHL_CALENDAR_ID`) are still unset, so the live page stays on the embed. Filling them switches to `BookingForm` + `/api/book` (still no em/ph on CAPI) without a code change.
4. Confirm the GHL calendar / sub-account does **not** also fire Pixel Schedule inside the iframe, or bookings will double-count.
5. **`PRIVACY_EFFECTIVE_DATE`** in `src/app/privacy/page.tsx` **must be set to the merge day** before this ships. It is currently `December 14, 2026`.
6. No deploy from this branch. Token must not be committed.

## Consent quote vs booking form

Privacy intro: “Where we ask for permission to call or text you, the consent checkbox reads:” then Legal’s verbatim Meta Lead Ads checkbox quote, including “about my strategy call request”. That quote is frozen and must not change with the on-site offer name. Then “That box is optional and unchecked.” plus the calendar-content-box sentence. The on-site `BookingForm` still has no TCPA checkbox; its line is still “By booking you agree to receive calls, texts and emails from Falcon Ridge Digital about your consultation.”
