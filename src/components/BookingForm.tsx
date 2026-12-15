"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { site } from "@/data/site";
import { TIMEZONE_LABEL, BUSINESS_TIMEZONE, type Availability } from "@/lib/booking";
import { track } from "@/lib/track";
import { storeEventIds } from "@/lib/meta-events";
import QualifierFields from "./QualifierFields";

type Status = "idle" | "sending" | "error";
type LoadState = "loading" | "ready" | "error";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthLabel = (y: number, m: number) =>
  new Date(Date.UTC(y, m, 1, 12)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const timeFormatter = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: BUSINESS_TIMEZONE });
const longDay = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

function isoOf(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default function BookingForm() {
  const router = useRouter();
  const [load, setLoad] = useState<LoadState>("loading");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [view, setView] = useState<{ y: number; m: number } | null>(null);
  const [dayIso, setDayIso] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<string | null>(null);
  const [step, setStep] = useState<"time" | "details">("time");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/book/availability", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data: Availability) => {
        if (cancelled) return;
        setAvailability({ days: data.days, slotMinutes: data.slotMinutes });
        const first = data.days[0]?.iso;
        if (first) {
          const [y, m] = first.split("-").map(Number);
          setView({ y, m: m - 1 });
        }
        setLoad("ready");
      })
      .catch(() => {
        if (!cancelled) setLoad("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openDays = useMemo(() => new Map((availability?.days ?? []).map((d) => [d.iso, d.slots])), [availability]);
  const months = useMemo(() => {
    const set = new Set((availability?.days ?? []).map((d) => d.iso.slice(0, 7)));
    return [...set].sort();
  }, [availability]);

  const contactLine = (
    <>
      call us at{" "}
      <a href={site.phoneHref} className="text-accent underline">
        {site.phone}
      </a>
    </>
  );

  if (load === "loading") return <p className="py-10 text-center text-sm text-ink-dim">Loading available times...</p>;
  if (load === "error" || !availability || availability.days.length === 0 || !view) {
    return (
      <p className="py-10 text-center text-sm text-ink-dim">
        The calendar didn&rsquo;t load. Refresh the page, or {contactLine} and we&rsquo;ll book you in.
      </p>
    );
  }

  const viewKey = `${view.y}-${String(view.m + 1).padStart(2, "0")}`;
  const viewIdx = months.indexOf(viewKey);
  const firstWeekday = new Date(Date.UTC(view.y, view.m, 1, 12)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0, 12)).getUTCDate();
  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const slots = dayIso ? openDays.get(dayIso) ?? [] : [];

  function shiftMonth(delta: number) {
    const next = months[viewIdx + delta];
    if (!next) return;
    const [y, m] = next.split("-").map(Number);
    setView({ y, m: m - 1 });
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!startTime) return;
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    const leadId = crypto.randomUUID();
    const schedId = crypto.randomUUID();
    storeEventIds(leadId, schedId);
    setStatus("sending");
    setErrorMsg("");
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, startTime, eventIds: { lead: leadId, schedule: schedId } }),
      });
      if (res.ok) {
        track("lead", { location: "booking-calendar", eventID: leadId });
        router.push("/confirmation");
        return;
      }
      const resBody = await res.json().catch(() => ({}));
      if (resBody?.reason === "slot_taken") {
        setErrorMsg("Someone just took that time. Please pick another one.");
        setStep("time");
        setStartTime(null);
      } else if (resBody?.reason === "missing_fields") {
        setErrorMsg("Please fill in every required field.");
      } else {
        setErrorMsg("We couldn't finish your booking online.");
      }
      setStatus("error");
    } catch {
      setStatus("error");
      setErrorMsg("We couldn't finish your booking online.");
    }
  }

  const navBtn =
    "flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-ink-dim transition hover:border-accent/60 hover:text-accent disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:text-ink-dim";

  if (step === "details" && startTime && dayIso) {
    return (
      <form onSubmit={onSubmit} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/5 px-5 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">Your consultation</p>
            <p className="mt-1 font-display text-lg font-semibold">
              {longDay(dayIso)} at {timeFormatter.format(new Date(startTime))} {TIMEZONE_LABEL}
            </p>
          </div>
          <button type="button" onClick={() => setStep("time")} className="text-sm text-ink-dim underline underline-offset-2 hover:text-ink">
            Change time
          </button>
        </div>
        <QualifierFields />
        <button
          type="submit"
          disabled={status === "sending"}
          className="w-full rounded-full bg-accent px-7 py-4 font-mono text-sm font-bold uppercase tracking-wide text-ground transition hover:bg-white disabled:opacity-60"
        >
          {status === "sending" ? "Booking..." : "Confirm My Consultation"}
        </button>
        <p className="text-center text-xs text-ink-dim/70">
          By booking you agree to receive calls, texts and emails from Falcon Ridge Digital about your consultation. Message
          and data rates may apply. Reply STOP to opt out.
        </p>
        {status === "error" && (
          <p className="text-center text-sm text-coral">
            {errorMsg} Please try again, or {contactLine} and we&rsquo;ll book it for you.
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1.15fr_1fr]">
      <div>
        <div className="mb-4 flex items-center justify-between">
          <button type="button" className={navBtn} onClick={() => shiftMonth(-1)} disabled={viewIdx <= 0} aria-label="Previous month">
            &larr;
          </button>
          <p className="font-display text-lg font-semibold">{monthLabel(view.y, view.m)}</p>
          <button
            type="button"
            className={navBtn}
            onClick={() => shiftMonth(1)}
            disabled={viewIdx >= months.length - 1}
            aria-label="Next month"
          >
            &rarr;
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((w) => (
            <p key={w} className="pb-2 font-mono text-[10px] uppercase tracking-widest text-ink-dim/70">
              {w}
            </p>
          ))}
          {cells.map((d, i) => {
            if (d === null) return <span key={`e${i}`} />;
            const iso = isoOf(view.y, view.m, d);
            const open = openDays.has(iso);
            const selected = iso === dayIso;
            return (
              <button
                key={iso}
                type="button"
                disabled={!open}
                onClick={() => {
                  setDayIso(iso);
                  setStartTime(null);
                }}
                aria-pressed={selected}
                aria-label={open ? `${longDay(iso)}, available` : undefined}
                className={`aspect-square rounded-xl text-sm font-medium transition ${
                  selected
                    ? "bg-accent text-ground"
                    : open
                      ? "border border-accent/30 bg-accent/10 text-ink hover:border-accent hover:bg-accent/20"
                      : "cursor-default text-ink-dim/30"
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-ink-dim/70">Times shown in {TIMEZONE_LABEL === "MT" ? "Mountain Time (MT)" : TIMEZONE_LABEL}.</p>
      </div>

      <div className="md:border-l md:border-white/10 md:pl-8">
        {!dayIso ? (
          <div className="flex h-full min-h-40 items-center justify-center text-center text-sm text-ink-dim">
            Pick a highlighted day to see open times.
          </div>
        ) : (
          <>
            <p className="mb-3 font-display text-base font-semibold">{longDay(dayIso)}</p>
            <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1">
              {slots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setStartTime(slot);
                    setStep("details");
                    setStatus("idle");
                    track("cta_click", { location: "booking-time-picked" });
                  }}
                  className="rounded-lg border border-white/10 px-3 py-2.5 text-sm font-medium text-ink transition hover:border-accent hover:bg-accent hover:text-ground"
                >
                  {timeFormatter.format(new Date(slot))}
                </button>
              ))}
            </div>
          </>
        )}
        {status === "error" && errorMsg && <p className="mt-4 text-sm text-coral">{errorMsg}</p>}
      </div>
    </div>
  );
}
