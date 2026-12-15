// Shared event_id helpers so the browser pixel and CAPI send the same ids
// (Meta dedupes on event_name + event_id).

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const META_LEAD_EVENT_ID_KEY = "frd_meta_lead_event_id";
export const META_SCHEDULE_EVENT_ID_KEY = "frd_meta_schedule_event_id";

export function isEventId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 64 && UUID_RE.test(value);
}

export function readStoredEventId(key: string): string | undefined {
  try {
    const value = sessionStorage.getItem(key);
    if (value) sessionStorage.removeItem(key);
    return isEventId(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function storeEventIds(leadId: string, schedId: string): void {
  try {
    sessionStorage.setItem(META_LEAD_EVENT_ID_KEY, leadId);
    sessionStorage.setItem(META_SCHEDULE_EVENT_ID_KEY, schedId);
  } catch {
    // Private mode / blocked storage: browser Schedule on /confirmation
    // will fire without an eventID; CAPI still uses the ids from /api/book.
  }
}
