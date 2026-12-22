import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const trackSrc = readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/lib/track.ts"),
  "utf8"
);

describe("track() vendor params", () => {
  it("keeps Pixel eventID dedupe and does not put eventID on GTM or GA4", () => {
    const deleteAt = trackSrc.indexOf("delete p.eventID");
    const gtmAt = trackSrc.indexOf("window.dataLayer.push");
    const ga4At = trackSrc.indexOf('window.gtag("event", GA4_NAMES[event]');
    const pixelAt = trackSrc.indexOf("window.fbq(\"track\", std, payload, { eventID })");
    assert.ok(deleteAt !== -1 && gtmAt !== -1 && ga4At !== -1 && pixelAt !== -1);
    assert.ok(deleteAt < gtmAt);
    assert.ok(deleteAt < ga4At);
    assert.ok(pixelAt > deleteAt);
    assert.equal(trackSrc.includes("window.fbq(\"track\", std, payload, { eventID })"), true);
    assert.equal(trackSrc.includes("...p,\n          ...money") || trackSrc.includes("...p,"), true);
  });
});
