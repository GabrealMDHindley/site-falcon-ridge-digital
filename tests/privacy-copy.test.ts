import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const privacySrc = readFileSync(path.join(root, "src/app/privacy/page.tsx"), "utf8");

const ADVERTISING_AND_MEASUREMENT_TEXT =
  "Advertising and measurement. We use Meta (Facebook and Instagram) tools, including the Meta Pixel and Conversions API, to measure and improve our ads. When you visit our site or submit a form, we may share information such as pages viewed, the action you took (for example, submitting a form or booking a call), your IP address, browser and device information, Meta cookie identifiers, and your email address and phone number in hashed (scrambled) form with Meta Platforms, Inc. Meta uses this to match your activity to its users, report ad results to us, and help show our ads to people. Meta's use of this information is governed by Meta's Privacy Policy (https://www.facebook.com/privacy/policy). You can control ad preferences in your Facebook or Instagram settings, and you can ask us to stop sharing your information for advertising by emailing help@falconridgedigital.com.";

describe("privacy copy", () => {
  it("includes the Legal advertising-and-measurement paragraph verbatim", () => {
    assert.equal(privacySrc.includes(ADVERTISING_AND_MEASUREMENT_TEXT), true);
    assert.equal(privacySrc.includes('href={META_PRIVACY_POLICY_URL}'), true);
    assert.equal(privacySrc.includes("mailto:${email}"), true);
  });

  it("uses PRIVACY_EFFECTIVE_DATE as the single effective-date constant, currently Dec 14 2026", () => {
    const matches = privacySrc.match(/PRIVACY_EFFECTIVE_DATE/g) ?? [];
    assert.ok(matches.length >= 2);
    assert.equal(privacySrc.includes('const PRIVACY_EFFECTIVE_DATE = "December 14, 2026"'), true);
    assert.equal((privacySrc.match(/const PRIVACY_EFFECTIVE_DATE/g) ?? []).length, 1);
  });

  it("quotes strategy call request, not strategy audit request, in the consent block", () => {
    assert.equal(privacySrc.includes("about my strategy call request"), true);
    assert.equal(privacySrc.includes("about my strategy audit request"), false);
  });
});
