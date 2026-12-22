"use client";

import { useEffect } from "react";
import { track } from "@/lib/track";
import { META_SCHEDULE_EVENT_ID_KEY, readStoredEventId } from "@/lib/meta-events";

// Fires the "booked" conversion once when the gated /confirmation page renders.
// Waits briefly so the afterInteractive base tags have loaded on a hard load.
export default function BookedTracker() {
  useEffect(() => {
    const eventID = readStoredEventId(META_SCHEDULE_EVENT_ID_KEY);
    const t = window.setTimeout(
      () => track("booked", { location: "confirmation", ...(eventID ? { eventID } : {}) }),
      800
    );
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
