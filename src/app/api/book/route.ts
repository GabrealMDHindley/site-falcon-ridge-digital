import { randomUUID } from "crypto";
import { after, NextResponse } from "next/server";
import {
  getAvailability,
  upsertContact,
  createAppointment,
  ghlConfigured,
  GhlApiError,
  GhlConfigError,
} from "@/lib/ghl";
import { clean, parseLead } from "@/lib/leadForm";
import { forwardConversion, leadWebhooksConfigured } from "@/lib/forward";
import { builtInAvailability } from "@/lib/schedule";
import { BOOKED_COOKIE } from "@/lib/booking";
import { originAndPathname, parseEventIds, sendCapiEvents } from "@/lib/meta-capi";
import { SITE_URL } from "@/lib/siteUrl";

// Books a consultation.
//  1. GHL calendar connected (GHL_API_KEY / GHL_LOCATION_ID / GHL_CALENDAR_ID):
//     contact upserted, real appointment created, GHL sends the invite and
//     runs the confirmation + reminder workflows.
//  2. Not connected, but a webhook is set (GHL_WEBHOOK_URL etc.): the booking
//     request (contact + chosen time) is delivered to the webhook(s).
//  3. Neither: 503, and the visitor is shown the phone number. A booking is
//     never accepted and then dropped.
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "invalid_body" }, { status: 400 });
  }
  // Honeypot: bots fill every field.
  if (typeof body.company_website === "string" && body.company_website) {
    return NextResponse.json({ ok: true });
  }

  const lead = parseLead(body);
  const startTime = clean(body.startTime, 40);
  if (!lead || !startTime) {
    return NextResponse.json({ ok: false, reason: "missing_fields" }, { status: 400 });
  }

  if (ghlConfigured()) {
    try {
      // Re-check live availability right before booking; GHL is the source of truth.
      const availability = await getAvailability();
      const stillFree = availability.days.some((d) => d.slots.includes(startTime));
      if (!stillFree) {
        return NextResponse.json({ ok: false, reason: "slot_taken" }, { status: 409 });
      }
      const contactId = await upsertContact(lead);
      await createAppointment({
        contactId,
        startTime,
        slotMinutes: availability.slotMinutes,
        title: `RV Park Consultation: ${lead.firstName} ${lead.lastName}${lead.parkName ? ` (${lead.parkName})` : ""}`,
      });
    } catch (err) {
      console.error("POST /api/book failed:", err);
      if (err instanceof GhlConfigError) {
        return NextResponse.json({ ok: false, reason: "not_configured" }, { status: 503 });
      }
      if (err instanceof GhlApiError) {
        return NextResponse.json({ ok: false, reason: "ghl_error" }, { status: 502 });
      }
      return NextResponse.json({ ok: false, reason: "unknown_error" }, { status: 500 });
    }
    await forwardConversion({ event: "booked", ...lead, startTime, source: "rv-funnel/booking" }).catch((err) =>
      console.error("forwardConversion failed:", err)
    );
  } else if (leadWebhooksConfigured()) {
    const valid = builtInAvailability().days.some((d) => d.slots.includes(startTime));
    if (!valid) {
      return NextResponse.json({ ok: false, reason: "slot_taken" }, { status: 409 });
    }
    const { sent } = await forwardConversion({ event: "booked", ...lead, startTime, source: "rv-funnel/booking" });
    if (sent.length === 0) {
      return NextResponse.json({ ok: false, reason: "delivery_failed" }, { status: 502 });
    }
  } else {
    return NextResponse.json({ ok: false, reason: "not_configured" }, { status: 503 });
  }

  const ids = parseEventIds(body, randomUUID);
  const cookieHeader = request.headers.get("cookie");
  const clientIp = request.headers.get("x-forwarded-for");
  const userAgent = request.headers.get("user-agent");
  after(() => {
    void sendCapiEvents({
      events: [
        { event_name: "Lead", event_id: ids.lead },
        { event_name: "Schedule", event_id: ids.schedule },
      ],
      event_source_url: originAndPathname(SITE_URL) || `${SITE_URL}/`,
      cookieHeader,
      clientIp,
      userAgent,
    }).catch(() => {
      // CAPI must never change booking success, cookies, or error logging.
    });
  });

  const res = NextResponse.json({ ok: true });
  // Gates /confirmation: only a visitor who just booked carries this cookie.
  res.cookies.set(BOOKED_COOKIE, randomUUID(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 1800,
  });
  return res;
}
