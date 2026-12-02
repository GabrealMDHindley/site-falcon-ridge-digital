import { BUSINESS_TIMEZONE, type Availability, type BookingDay } from "./booking";

// Built-in schedule the calendar shows until the GoHighLevel calendar is
// connected: weekdays, 9:00 AM to 5:00 PM business time, 30 minute calls,
// starting tomorrow, three weeks out. Once GHL_* env vars are set, live GHL
// availability replaces this automatically.
const START_HOUR = 9;
const END_HOUR = 17;
const SLOT_MINUTES = 30;
const DAYS_AHEAD = 21;

function tzOffsetMs(instant: number, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - instant;
}

/** UTC instant for a wall-clock time in `tz`. */
function zonedToUtc(y: number, m: number, d: number, h: number, min: number, tz: string): number {
  const guess = Date.UTC(y, m, d, h, min);
  let t = guess - tzOffsetMs(guess, tz);
  t = guess - tzOffsetMs(t, tz);
  return t;
}

function localDateParts(instant: number, tz: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(instant))
    .split("-")
    .map(Number);
  return { y: parts[0], m: parts[1] - 1, d: parts[2] };
}

export function builtInAvailability(now = Date.now(), tz = BUSINESS_TIMEZONE): Availability {
  const today = localDateParts(now, tz);
  const days: BookingDay[] = [];
  for (let i = 1; i <= DAYS_AHEAD; i++) {
    const noonUtc = Date.UTC(today.y, today.m, today.d + i, 12);
    const date = new Date(noonUtc);
    const weekday = date.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth();
    const d = date.getUTCDate();
    const slots: string[] = [];
    for (let mins = START_HOUR * 60; mins < END_HOUR * 60; mins += SLOT_MINUTES) {
      slots.push(new Date(zonedToUtc(y, m, d, Math.floor(mins / 60), mins % 60, tz)).toISOString());
    }
    const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    days.push({ iso, slots });
  }
  return { days, slotMinutes: SLOT_MINUTES };
}
