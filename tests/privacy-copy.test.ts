import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const privacySrc = readFileSync(path.join(root, "src/app/privacy/page.tsx"), "utf8");

const META_PIXEL_AND_CAPI_TEXT =
  "We use Meta (Facebook and Instagram) tools, including the Meta Pixel and Conversions API, to measure and improve our ads. When you visit our site or submit a form, we may share information such as pages viewed, the action you took (for example, submitting a form or booking a call), your IP address, browser and device information, and Meta cookie identifiers with Meta Platforms, Inc. Meta uses this to match your activity to its users, report ad results to us, and help show our ads to people. Meta's use of this information is governed by Meta's Privacy Policy (https://www.facebook.com/privacy/policy). You can control ad preferences in your Facebook or Instagram settings, and you can ask us to stop sharing your information for advertising by emailing help@falconridgedigital.com.";

const META_SHARE_ENTRY =
  "Meta Platforms, Inc., for ad measurement and advertising (Meta Pixel, Conversions API and Lead Ads), as described in Section 6.";

const CONSENT_INTRO = "Where we ask for permission to call or text you, the consent checkbox reads:";
const CONSENT_OPTIONAL = "That box is optional and unchecked.";
const CALENDAR_BOX =
  "Our website booking calendar currently shows a separate, required box confirming you want to receive content from us. That box is not consent to automated or AI calls or texts, and we do not place automated or AI calls or texts based on it.";
const CALIFORNIA_SHARING =
  "Some laws, including California&rsquo;s, call this &apos;sharing&apos; for cross-context behavioral";
const OPT_OUT =
  "To opt out, limit ads through your Meta ad settings, block or clear cookies in your browser, and";

describe("privacy copy", () => {
  it("keeps the Meta Pixel and Conversions API paragraph inside Section 6 as a sub-part", () => {
    assert.equal(privacySrc.includes(META_PIXEL_AND_CAPI_TEXT), true);
    assert.equal(privacySrc.includes('href={META_PRIVACY_POLICY_URL}'), true);
    assert.equal(privacySrc.includes("mailto:${email}"), true);
    assert.equal(privacySrc.includes('Meta Pixel and Conversions API'), true);
    assert.equal(privacySrc.includes("<h3 className={h3}>Meta Pixel and Conversions API</h3>"), true);
    assert.equal(privacySrc.includes("<MetaPixelAndConversionsApi />"), true);

    const section6 = privacySrc.indexOf("6. We don&rsquo;t sell your data");
    const section7 = privacySrc.indexOf("7. Your choices and rights");
    const usage = privacySrc.indexOf("<MetaPixelAndConversionsApi />");
    const component = privacySrc.indexOf("function MetaPixelAndConversionsApi");
    const subPart = privacySrc.indexOf("<h3 className={h3}>Meta Pixel and Conversions API</h3>");
    assert.ok(section6 !== -1 && section7 !== -1 && usage !== -1 && component !== -1 && subPart !== -1);
    assert.ok(section6 < usage && usage < section7);
    assert.ok(component < subPart);
    assert.equal(privacySrc.includes("<h2 className={h2}>Advertising and measurement</h2>"), false);
    assert.equal(privacySrc.includes("Advertising and measurement. We use Meta"), false);
  });

  it("does not mention hashed email or phone in the Meta paragraph", () => {
    assert.equal(/hashed/i.test(META_PIXEL_AND_CAPI_TEXT), false);
    assert.equal(META_PIXEL_AND_CAPI_TEXT.includes("email address and phone number"), false);
    assert.equal(META_PIXEL_AND_CAPI_TEXT.includes("hashed (scrambled)"), false);
  });

  it("uses the Legal Meta share entry and consent wording exactly", () => {
    assert.equal(privacySrc.includes(META_SHARE_ENTRY), true);
    assert.equal(privacySrc.includes(CONSENT_INTRO), true);
    assert.equal(privacySrc.includes(CONSENT_OPTIONAL), true);
    assert.equal(privacySrc.includes(CALENDAR_BOX), true);
    assert.equal(privacySrc.includes("On our Meta Lead Ads forms and our website booking form, the consent checkbox reads:"), false);
    assert.equal(privacySrc.includes("The consent wording on our lead forms reads:"), false);
    assert.equal(privacySrc.includes("about my strategy call request"), true);
    assert.equal(privacySrc.includes("about my Free Strategy Call request"), false);
    assert.equal(privacySrc.includes("about my Strategy Call request"), false);
    assert.equal(privacySrc.includes("about my strategy audit request"), false);
    assert.equal(
      privacySrc.includes(
        '{BOOKING_VIA_GHL_WIDGET ? "a consultation" : "a consultation (our free strategy audit)"}, and send reminders'
      ),
      true
    );
  });

  it("restores accurate Section 6 California sharing and opt-out, without custom audiences", () => {
    const section6 = privacySrc.indexOf("6. We don&rsquo;t sell your data");
    const section7 = privacySrc.indexOf("7. Your choices and rights");
    const block = privacySrc.slice(section6, section7);
    assert.equal(block.includes(CALIFORNIA_SHARING), true);
    assert.equal(block.includes(OPT_OUT), true);
    assert.equal(block.includes("email {site.email}"), true);
    assert.equal(block.includes("and email addresses through the custom audiences described in section 4"), false);
    assert.equal(block.includes("remove you from our custom audiences"), false);
    assert.equal(privacySrc.includes("const CUSTOM_AUDIENCES_APPROVED = false"), true);
    assert.equal(
      privacySrc.includes("Must stay false until the custom-audiences privacy clause is restored and Legal"),
      true
    );
  });

  it("leaves Section 4's phone-upload sentence unchanged", () => {
    assert.equal(
      privacySrc.includes(
        "We never upload phone numbers, mobile information or text consent data to Meta or anyone else for marketing."
      ),
      true
    );
  });

  it("uses PRIVACY_EFFECTIVE_DATE as the single effective-date constant, currently Dec 14 2026", () => {
    const matches = privacySrc.match(/PRIVACY_EFFECTIVE_DATE/g) ?? [];
    assert.ok(matches.length >= 2);
    assert.equal(privacySrc.includes('const PRIVACY_EFFECTIVE_DATE = "December 14, 2026"'), true);
    assert.equal((privacySrc.match(/const PRIVACY_EFFECTIVE_DATE/g) ?? []).length, 1);
  });
});

describe("offer name", () => {
  it("uses Strategy Call in visitor copy, never Free, and leaves Legal privacy wording", () => {
    const siteSrc = readFileSync(path.join(root, "src/data/site.ts"), "utf8");
    const confirmationSrc = readFileSync(path.join(root, "src/app/confirmation/page.tsx"), "utf8");
    const ogSrc = readFileSync(path.join(root, "src/app/opengraph-image.tsx"), "utf8");
    const pageSrc = readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
    assert.equal(siteSrc.includes("Strategy Call. No contract to talk."), true);
    assert.equal(siteSrc.includes('label: "Strategy Call"'), true);
    assert.equal(siteSrc.includes('CTA_LABEL = "Book Your Strategy Call"'), true);
    assert.equal(siteSrc.includes("Book a Strategy Call."), true);
    assert.equal(siteSrc.includes("What happens on the Strategy Call?"), true);
    assert.equal(siteSrc.includes("Free Strategy Call"), false);
    assert.equal(confirmationSrc.includes("Your Strategy Call is confirmed."), true);
    assert.equal(ogSrc.includes("Book a Strategy Call."), true);
    assert.equal(/strategy audit/i.test(siteSrc + confirmationSrc + ogSrc + pageSrc), false);
    assert.equal(/\bfree\b/i.test(siteSrc + confirmationSrc + ogSrc + pageSrc), false);
    assert.equal(privacySrc.includes("about my strategy call request"), true);
  });
});
