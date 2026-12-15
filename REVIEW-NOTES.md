# FIR-59 conversion tracking — review notes

Branch: `cursor/falcon-conversion-tracking`. No PR, no deploy, no env var changes.

## Files changed

- `src/lib/meta-capi.ts` — hashing, Graph payload builder, `/api/capi` request handler
- `src/lib/ghl-booking-message.ts` — origin + `msgsndr-booking-complete` parser and once-per-booking handler
- `src/lib/useGhlBookingConversion.ts` — client hook used by the HighLevel embed
- `src/lib/meta-events.ts` — shared `event_id` UUID helpers / sessionStorage keys
- `src/lib/track.ts` — Pixel `eventID` option so browser and CAPI dedupe
- `src/app/api/capi/route.ts` — POST `/api/capi`
- `src/app/api/book/route.ts` — after a successful book, CAPI Lead + Schedule (isolated; cookie / GHL / validation unchanged)
- `src/components/GhlBookingWidget.tsx` — mounts the listener
- `src/components/BookingForm.tsx` — generates event ids, sends them with `/api/book`, fires Pixel Lead with `eventID`
- `src/components/BookedTracker.tsx` — Pixel Schedule with the stored `eventID`
- `src/app/privacy/page.tsx` — Legal advertising/measurement section; consent quote “strategy call”; effective-date comment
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

**Origins allowed:** `https` hostnames equal to, or a subdomain of, `leadconnectorhq.com`, `msgsndr.com`, or `gohighlevel.com`. Lookalikes (`leadconnectorhq.com.evil.com`) are rejected.

**Booking-complete shape** (array, first element exact):

```js
["msgsndr-booking-complete", { fingerprint: "…", calendarId: "…" }]
```

`form_embed.js` does **not** emit this event. It handles `iframeLoaded`, `fetch-query-params`, `fetch-sticky-contacts`, `set-sticky-contacts`, `modify-parent-url`. The calendar iframe posts `msgsndr-booking-complete` after a confirmed book.

Sources:

- Live widget `form_embed.js` (https://link.msgsndr.com/js/form_embed.js) — inspected; no `msgsndr-booking-complete`
- Widget iframe origin from `GhlBookingWidget.tsx` (`api.leadconnectorhq.com`)
- Community / GTM listeners documenting the array payload from that origin: [Iyke76/gohighlevel-booking-gtm-listener](https://github.com/Iyke76/gohighlevel-booking-gtm-listener), [Iyrex Media](https://iyrexmedia.com/gtm-form-listeners/gohighlevel-booking/), [KRM Digital](https://krmdigital.uk/blog/form-tracking-connectorhq/), [Analyst Bappy](https://analystbappy.com/resources/track-booking-widgets-iframe-forms-gtm)

White-label custom domains are **not** allowlisted. Revisit if the calendar iframe moves off LeadConnector hosts.

Other messages (resize, sticky contacts, query params) are ignored. Dedupe key is `fingerprint` when present, else once per calendar id per page.

## Why both Lead and Schedule

Ads asked for **Schedule** as the booking conversion. **Lead** is what the built-in calendar already fires on a successful book (`BookingForm` → `track("lead")`). Without Lead on the embed path, embed bookings would vanish from any campaign optimizing on Lead. Same `event_id`s go to Pixel and CAPI so Meta can dedupe.

## What is sent to Meta (Legal check vs privacy page)

CAPI sends **only** Lead and Schedule, and **only** after a form submit (`/api/book`) or a confirmed embed booking (`msgsndr-booking-complete`). Pixel PageView is unchanged from the existing loader.

Each CAPI event has only:

| Field | Notes |
| --- | --- |
| `event_name` | `Lead` or `Schedule` |
| `event_time` | unix seconds |
| `event_source_url` | same-origin URL |
| `action_source` | `website` |
| `event_id` | UUID shared with the Pixel |
| `user_data.client_ip_address` | first `x-forwarded-for` hop |
| `user_data.client_user_agent` | request UA |
| `user_data.fbp` / `fbc` | `_fbp` / `_fbc` cookies; `fbc` from `fbclid` only if `_fbc` is missing |
| `user_data.em` / `ph` | SHA-256 of normalized email / phone, **only** on the built-in `/api/book` path |

Never sent: raw email/phone, names, free text, messages, budget, park fields, Limited Data Use flags. The embed `/api/capi` body has no contact fields (the iframe does not give them to us). Graph version: **v26.0** ([Graph API changelog](https://developers.facebook.com/docs/graph-api/changelog/versions/)).

The new privacy section “Advertising and measurement” describes Pixel + CAPI, hashed email/phone, and how to opt out (`help@falconridgedigital.com`).

## Captain / ops

1. **`META_CAPI_TOKEN`** — Conversions API access token for pixel `1445433837205699`. Until it is set in Vercel, `/api/capi` and `/api/book` CAPI calls are a silent 204/no-op. Pixel Lead/Schedule on the embed still fire in the browser when the public pixel id is set.
2. Optional **`META_TEST_EVENT_CODE`** — forwarded as `test_event_code` when set. Leave unset in production.
3. **HighLevel API settings** (`GHL_API_KEY`, `GHL_LOCATION_ID`, `GHL_CALENDAR_ID`) are still unset, so the live page stays on the embed. Filling them switches to `BookingForm` + `/api/book` (hashed em/ph on CAPI) without a code change.
4. Confirm the GHL calendar / sub-account does **not** also fire Pixel Schedule inside the iframe, or bookings will double-count.
5. **`PRIVACY_EFFECTIVE_DATE`** in `src/app/privacy/page.tsx` **must be set to the merge day** before this ships. It is currently `December 14, 2026`.
6. No deploy from this branch. Token must not be committed.

## Consent quote vs booking form

Privacy lead-form quote (after this change) uses “about my strategy **call** request”. The on-site `BookingForm` does not contain that TCPA checkbox; its line is still “By booking you agree to receive calls, texts and emails from Falcon Ridge Digital about your consultation.” It does not say “audit”. See the summary for both strings.
