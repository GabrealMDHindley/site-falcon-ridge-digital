import type { Metadata } from "next";
import { site } from "@/data/site";
import { SHARE_IMAGE, absoluteUrl } from "@/lib/siteUrl";

/**
 * Values that still need the client's confirmation before merge.
 *
 * Web Dev notes (do not render on the page; do not fill these in from the repo):
 * - Confirm whether GHL calendar mode is live today vs webhook mode.
 * - Confirm server logging and any UTM or referrer data stored with a booking.
 * - Confirm Vercel as the hosting provider named in section 3.
 * - Add any other analytics or ad tags if they are turned on (for example Google Tag Manager, Google Analytics, Google Ads, Microsoft Ads).
 * - Confirm whether texts are sent today.
 */
/**
 * PRIVACY_EFFECTIVE_DATE is the policy's published effective date.
 * It must equal the merge day. Set it on merge day before this ships.
 */
const PRIVACY_EFFECTIVE_DATE = "December 14, 2026";

const PRIVACY_RETENTION_PERIOD = "24 months";
const PRIVACY_RESPONSE_DAYS = "30";

/**
 * If Ads and the captain or Bryce don't approve email custom audiences, set it to false,
 * which removes the sentence "We may also upload ... leave them out." and changes
 * section 6 to cover only the Meta Pixel.
 */
const CUSTOM_AUDIENCES_APPROVED = false;

/**
 * Client Ops' PR #3 (branch interim/ghl-booking-widget) replaces the booking form
 * with HighLevel's embedded calendar; set this to false if PR #3 doesn't merge.
 */
const BOOKING_VIA_GHL_WIDGET = true;

// The frd_booked cookie text (section 4) and the CRM error-log sentence (section 8)
// stay in both booking modes while /api/book is still deployed. Remove both once
// the old form route is deleted.

const TITLE = "Privacy Policy: Booking Site and Lead Forms";
const DESCRIPTION =
  "Privacy policy for the Falcon Ridge Digital booking site and lead forms on Facebook and Instagram. What we collect, how we use it, who we share it with, and your choices.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: absoluteUrl("/privacy") },
  openGraph: {
    title: `${TITLE} | Falcon Ridge Digital`,
    description: DESCRIPTION,
    url: absoluteUrl("/privacy"),
    siteName: site.name,
    type: "website",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | Falcon Ridge Digital`,
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

function ToConfirm() {
  return (
    <span className="rounded-sm bg-accent/15 px-1.5 py-0.5 font-mono text-[0.8em] font-semibold tracking-wide text-accent">
      [TO CONFIRM]
    </span>
  );
}

function Slot({ value }: { value: string | null }) {
  const trimmed = value?.trim() ?? "";
  return trimmed ? <>{trimmed}</> : <ToConfirm />;
}

function HighLevelPrivacyLink() {
  return (
    <a
      href="https://www.gohighlevel.com/privacy-policy"
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent underline-offset-2 hover:underline"
    >
      HighLevel&rsquo;s privacy policy
    </a>
  );
}

function CloudflarePrivacyLink() {
  return (
    <a
      href="https://www.cloudflare.com/privacypolicy/"
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent underline-offset-2 hover:underline"
    >
      Cloudflare&rsquo;s privacy policy
    </a>
  );
}

const h2 = "mt-12 font-display text-2xl font-semibold text-ink sm:text-3xl";
const h3 = "mt-8 font-display text-xl font-semibold text-ink";
const p = "mt-4 text-base leading-relaxed text-ink-dim";
const ul = "mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-ink-dim";
const link = "break-all text-accent underline-offset-2 hover:underline";

const META_PRIVACY_POLICY_URL = "https://www.facebook.com/privacy/policy";

// Legal-approved paragraph (internal draft). Keep this string verbatim.
const ADVERTISING_AND_MEASUREMENT_TEXT =
  "Advertising and measurement. We use Meta (Facebook and Instagram) tools, including the Meta Pixel and Conversions API, to measure and improve our ads. When you visit our site or submit a form, we may share information such as pages viewed, the action you took (for example, submitting a form or booking a call), your IP address, browser and device information, Meta cookie identifiers, and your email address and phone number in hashed (scrambled) form with Meta Platforms, Inc. Meta uses this to match your activity to its users, report ad results to us, and help show our ads to people. Meta's use of this information is governed by Meta's Privacy Policy (https://www.facebook.com/privacy/policy). You can control ad preferences in your Facebook or Instagram settings, and you can ask us to stop sharing your information for advertising by emailing help@falconridgedigital.com.";

function AdvertisingAndMeasurement() {
  const body = ADVERTISING_AND_MEASUREMENT_TEXT.replace(/^Advertising and measurement\. /, "");
  const policyWrap = `(${META_PRIVACY_POLICY_URL})`;
  const policyAt = body.indexOf(policyWrap);
  const email = site.email;
  const emailAt = body.indexOf(email);
  const beforePolicy = policyAt === -1 ? body : body.slice(0, policyAt);
  const between = policyAt === -1 || emailAt === -1 ? "" : body.slice(policyAt + policyWrap.length, emailAt);
  const afterEmail = emailAt === -1 ? "" : body.slice(emailAt + email.length);
  return (
    <>
      <h2 className={h2}>Advertising and measurement</h2>
      <p className={p}>
        {beforePolicy}(
        <a href={META_PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer" className={link}>
          {META_PRIVACY_POLICY_URL}
        </a>
        ){between}
        <a href={`mailto:${email}`} className="text-accent underline-offset-2 hover:underline">
          {email}
        </a>
        {afterEmail}
      </p>
    </>
  );
}

export default function PrivacyPage() {
  return (
    <section className="px-6 pb-24 pt-36 sm:px-8 md:pb-32">
      <article className="mx-auto max-w-3xl">
        <h1 className="text-balance font-display text-4xl font-medium leading-tight sm:text-5xl">{TITLE}</h1>
        <p className="mt-4 text-base font-medium leading-relaxed text-ink">
          <strong className="font-semibold text-ink">Effective date: </strong>
          <Slot value={PRIVACY_EFFECTIVE_DATE} />
        </p>

        <h2 className={h2}>1. Who we are</h2>
        <p className={p}>
          This policy is from Falcon Ridge Digital (&quot;we,&quot; &quot;us&quot;). We provide marketing services to RV
          park and campground owners and operators.
        </p>
        <p className={p}>Contact us:</p>
        <ul className={ul}>
          <li>
            Email:{" "}
            <a href={`mailto:${site.email}`} className="text-accent underline-offset-2 hover:underline">
              {site.email}
            </a>
          </li>
          <li>
            Phone:{" "}
            <a href={site.phoneHref} className="text-accent underline-offset-2 hover:underline">
              {site.phone}
            </a>
          </li>
        </ul>

        <h2 className={h2}>2. What this policy covers</h2>
        <p className={p}>This policy covers personal information we collect:</p>
        <ul className={ul}>
          <li>on this booking site, book.falconridgedigital.com, including its booking form and confirmation page; and</li>
          <li>through our lead forms on Facebook and Instagram (Meta Lead Ads instant forms).</li>
        </ul>
        <p className={p}>
          Our main website, falconridgedigital.com, has its own privacy policy at{" "}
          <a
            href="https://falconridgedigital.com/privacy-policy/"
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-accent underline-offset-2 hover:underline"
          >
            https://falconridgedigital.com/privacy-policy/
          </a>
          .
        </p>

        <h2 className={h2}>3. Information from ads, lead forms and booking requests</h2>

        <h3 className={h3}>What we collect</h3>
        <p className={p}>
          <strong className="font-semibold text-ink">From Meta Lead Ads forms:</strong> your full name, email address and
          phone number (Meta may fill these in from your Facebook or Instagram profile), your park or business name, your
          state or ZIP code, and your answers to our questions: whether you own or manage an RV park or campground, how
          many sites your park has, and how most of your bookings come in today. We also receive details about the ad
          and form you responded to, such as the ad, ad set, campaign and form names.
        </p>
        {BOOKING_VIA_GHL_WIDGET ? (
          <p className={p}>
            When you book a consultation, you enter your first and last name, phone number and email address, and
            optionally your state, postal code and any additional information, into a scheduling calendar provided by
            HighLevel (LeadConnector), our scheduling and customer-relationship provider, which is embedded on this page.
            We also record whether you checked the optional box agreeing to calls and texts. HighLevel collects that
            information for us and stores it in our account so we can confirm and manage your appointment. Our own
            website server does not receive or store it. See section 4 for the usage information HighLevel&rsquo;s
            calendar collects.
          </p>
        ) : (
          <p className={p}>
            <strong className="font-semibold text-ink">From the booking form on this site:</strong> your first and last
            name, email address, mobile phone number, park name, property type, number of sites, your main goal, anything
            you choose to tell us in the notes field, and the date and time you book.
          </p>
        )}
        <p className={p}>
          If you submit one of our lead forms on Facebook or Instagram, Meta sends your answers to us through its Lead
          Ads integration, together with the names of the ad, ad set, campaign and form you responded to. They go
          straight into our customer-relationship system, HighLevel (LeadConnector), which stores lead and booking
          details for us. Meta handles the information you enter on its platforms under Meta&rsquo;s own Privacy Policy.
        </p>
        <p className={p}>
          <strong className="font-semibold text-ink">Technical information:</strong> when you visit this site, our
          hosting provider and Meta&rsquo;s pixel may collect technical data such as your IP address, browser and device
          type, the pages you view, the page that referred you, and the date and time of your visit. Our hosting provider
          may also keep standard server logs of requests to the site.
        </p>

        <h3 className={h3}>How we use it</h3>
        <p className={p}>We use this information to:</p>
        <ul className={ul}>
          <li>respond to your request;</li>
          <li>
            schedule, confirm and hold{" "}
            {BOOKING_VIA_GHL_WIDGET ? "a consultation" : "a consultation (our free strategy audit)"}, and send reminders
            and follow-ups about it;
          </li>
          <li>follow up with you by email or phone about our services; and</li>
          <li>measure how our ads and this site perform, and improve them.</li>
        </ul>
        <p className={p}>
          <strong className="font-semibold text-ink">Call and text consent:</strong> Our lead forms include an optional
          checkbox or yes/no question, unchecked or unanswered by default, that lets you agree to receive calls and text
          messages from Falcon Ridge Digital at the number you provide, including calls or texts made with an automated
          system or an AI-generated
          voice. Consent is not a condition of purchase. If you check the box or answer yes, we keep a record that you gave consent,
          the date and time, the consent wording you agreed to, and the form you used. You can withdraw consent at any
          time by replying STOP to a text, telling us during a call, or emailing {site.email}. We will only send
          marketing calls or texts to people who have given this consent.
        </p>
        <p className={p}>The consent wording on our lead forms reads:</p>
        <blockquote className="mt-4 border-l-2 border-accent/60 bg-white/[0.04] px-4 py-3 text-base leading-relaxed text-ink-dim">
          By checking this box, I agree that Falcon Ridge Digital may call and text me at the phone number I provided,
          including calls that use an automated system or an AI-generated or artificial voice, and texts sent with
          automated technology, about my strategy call request and Falcon Ridge Digital&apos;s marketing services.
          Consent is not a condition of any purchase or of submitting this form. Message frequency varies. Message and
          data rates may apply. Reply STOP to opt out or HELP for help; you can also say &quot;stop&quot; on a call or
          email {site.email}. See our Privacy Policy (<a href="https://book.falconridgedigital.com/privacy" className="break-all text-accent underline-offset-2 hover:underline">https://book.falconridgedigital.com/privacy</a>) and Terms (<a href="https://falconridgedigital.com/terms-conditions/" target="_blank" rel="noopener noreferrer" className="break-all text-accent underline-offset-2 hover:underline">https://falconridgedigital.com/terms-conditions/</a>).
        </blockquote>
        <p className={p}>
          <strong className="font-semibold text-ink">Texts:</strong> We send transactional texts about your booking, and
          marketing texts only if you gave the consent described above. Message frequency varies. Message and data rates
          may apply. Reply <strong className="font-semibold text-ink">STOP</strong> to opt out at any time, or{" "}
          <strong className="font-semibold text-ink">HELP</strong> for help. Agreeing to receive texts is not a condition
          of buying anything from us.
        </p>
        <p className={p}>
          <strong className="font-semibold text-ink">Call recording:</strong> Calls with Falcon Ridge Digital, including
          calls with our AI assistant, may be recorded or transcribed for quality and follow-up. If a call is recorded,
          we will tell you at the start of the call. If you do not want the call recorded, tell us and we will end the
          call, and a member of our team will call you back.
        </p>
        <p className={p}>We may also use information to comply with the law and to protect our rights.</p>

        <h3 className={h3}>Who we share it with</h3>
        <p className={p}>
          We share information with service providers that work for us and are only allowed to use it to provide their
          services to us, including:
        </p>
        <ul className={ul}>
          <li>
            <strong className="font-semibold text-ink">HighLevel (GoHighLevel):</strong> our customer relationship
            management (CRM), scheduling and messaging system, where lead and booking details are stored.
          </li>
          <li>
            <strong className="font-semibold text-ink">Meta Platforms:</strong> the platform our Lead Ads forms run on
            and the source of the Meta Pixel on this site. Meta handles information under its own privacy policy.
          </li>
          <li>
            <strong className="font-semibold text-ink">Vercel:</strong> the company that hosts this booking site.
          </li>
        </ul>
        <p className={p}>
          <strong className="font-semibold text-ink">We do not sell your personal information.</strong> We do not share
          it with third parties for their own marketing.
        </p>
        <p className={p}>
          <strong className="font-semibold text-ink">Mobile information and text consent:</strong> No mobile information
          or SMS consent data will be shared with or sold to third parties or affiliates for marketing purposes. Text
          messaging originator opt-in data and consent will not be shared with any third parties.
        </p>
        <p className={p}>We may disclose information if required by law, or to protect our rights, safety or property.</p>

        <h3 className={h3}>How long we keep it</h3>
        <p className={p}>
          We keep lead and booking information for up to {PRIVACY_RETENTION_PERIOD} after our last contact with you,
          unless you become a client, in which case we keep it for as long as we work together and as long as needed for
          legal, tax or accounting purposes. We keep opt-out records so we can honor your request. You can ask us to
          delete your information sooner (see section 7).
        </p>

        <h2 className={h2}>4. Cookies and analytics</h2>
        <p className={p}>This site uses:</p>
        <ul className={ul}>
          <li>
            <strong className="font-semibold text-ink">
              A booking cookie (<code className="font-mono text-sm">frd_booked</code>):
            </strong>{" "}
            set after you book, so the confirmation page can be shown to you. It expires after 30 minutes.
          </li>
        </ul>
        <p className={p}>
          We use the Meta Pixel on this site. It lets Meta, and us, see that a browser visited pages here or booked a
          call, so we can measure our ads and show them to people who visited this site.
          {CUSTOM_AUDIENCES_APPROVED ? (
            <>
              {" "}
              We may also upload the email addresses of people who contact us to Meta to build custom audiences. Meta
              matches them in hashed form, so we can show our ads to people who have already contacted us, or leave them
              out.
            </>
          ) : null}{" "}
          We never upload phone numbers, mobile information or text consent data to Meta or anyone else for marketing.
          Meta&rsquo;s own use of this data is covered by Meta&rsquo;s Privacy Policy.{" "}
          {BOOKING_VIA_GHL_WIDGET ? (
            <>
              Our booking calendar is provided by HighLevel. When you use it, HighLevel collects usage information for
              us, such as how you reached the page (referring site and campaign tags), the steps you take in the booking
              form, your browser, operating system and device type, and an identifier stored in your browser&rsquo;s
              local storage. HighLevel uses this to run the calendar and give us booking analytics, not to show you ads.
              The calendar also uses Cloudflare Turnstile to check that bookings come from real people, which may process
              your IP address and browser information under <CloudflarePrivacyLink />. <HighLevelPrivacyLink /> describes
              its practices. Apart from the Meta Pixel and that calendar, we do not currently use other advertising or
              analytics tags.
            </>
          ) : (
            <>We do not currently use other advertising or analytics tags on this site.</>
          )}{" "}
          If we add any, such as Google or Microsoft ad tags, we will update this policy first.
        </p>
        <p className={p}>
          <strong className="font-semibold text-ink">Do Not Track:</strong> Some browsers send a &quot;Do Not Track&quot;
          signal. There is no common standard for how sites should respond to these signals, and this site does not
          change its behavior when it receives one. Third parties such as Meta may collect information about your online
          activity over time and across different websites when you use this site. You can limit ad tracking through your
          browser settings and your Facebook or Instagram ad preferences.
        </p>

        <AdvertisingAndMeasurement />

        <h2 className={h2}>5. Text messages (SMS)</h2>
        <ul className={ul}>
          <li>We send texts only to people who have agreed to receive them from Falcon Ridge Digital.</li>
          <li>
            Texts may include replies to your request, booking confirmations and reminders, and follow-ups about our
            services.
          </li>
          <li>Message frequency varies. Message and data rates may apply.</li>
          <li>
            Reply <strong className="font-semibold text-ink">STOP</strong> to opt out of texts. Reply{" "}
            <strong className="font-semibold text-ink">HELP</strong> for help, or contact us at {site.email} or{" "}
            {site.phone}.
          </li>
          <li>Agreeing to receive texts is not a condition of any purchase.</li>
        </ul>

        <h2 className={h2}>6. We don&rsquo;t sell your data</h2>
        <p className={p}>
          We do not sell your personal information. We do share limited information with Meta for advertising: browsing
          activity on this site through the Meta Pixel
          {CUSTOM_AUDIENCES_APPROVED
            ? ", and email addresses through the custom audiences described in section 4"
            : ""}
          . Some laws, including California&rsquo;s, call this &apos;sharing&apos; for cross-context behavioral
          advertising.{" "}
          {CUSTOM_AUDIENCES_APPROVED ? (
            <>
              To opt out, email {site.email} and we will remove you from our custom audiences and stop including your
              email in future uploads. You can also limit ads through your Meta ad settings and block or clear cookies
              in your browser.
            </>
          ) : (
            <>
              To opt out, limit ads through your Meta ad settings, block or clear cookies in your browser, and email{" "}
              {site.email}.
            </>
          )}
        </p>

        <h2 className={h2}>7. Your choices and rights</h2>
        <ul className={ul}>
          <li>
            <strong className="font-semibold text-ink">Access, correction and deletion:</strong> email {site.email} to
            ask for a copy of the information we hold about you, to correct it, or to delete it. We may need to confirm
            your identity, and we may keep some information where the law requires or allows it.
          </li>
          <li>
            <strong className="font-semibold text-ink">Email:</strong> use the unsubscribe link in our marketing emails,
            or email us.
          </li>
          <li>
            <strong className="font-semibold text-ink">Texts:</strong> reply STOP.
          </li>
          <li>
            <strong className="font-semibold text-ink">Response time:</strong> we aim to respond within{" "}
            {PRIVACY_RESPONSE_DAYS} days.
          </li>
          <li>
            <strong className="font-semibold text-ink">California residents:</strong> California law gives some residents
            rights over their personal information, such as the rights to know, delete and correct it, and to not be
            discriminated against for using those rights. Even if those laws do not apply to us, you can make these
            requests by emailing {site.email} and we will respond as described above.
          </li>
        </ul>

        <h2 className={h2}>8. Security</h2>
        <p className={p}>
          We use reasonable measures to protect personal information, such as limiting access to the people and providers
          who need it. No system is completely secure, so we cannot guarantee security.
        </p>
        <p className={p}>
          If a booking fails, our server error log may briefly record part of the response from our CRM provider, which
          can include your contact details. We keep these logs only as long as needed to fix errors.
        </p>

        <h2 className={h2}>9. Children</h2>
        <p className={p}>
          This site and our forms are meant for business owners and operators. They are not directed to children under
          13, and we do not knowingly collect personal information from children under 13. If you believe a child has
          given us information, contact us and we will delete it.
        </p>

        <h2 className={h2}>10. Changes to this policy</h2>
        <p className={p}>
          We may update this policy from time to time. When we do, we will post the updated policy on this page and
          change the effective date above. If we make a material change, we will make it clear on this page.
        </p>

        <h2 className={h2}>11. Contact us</h2>
        <p className={p}>Questions about this policy or your information:</p>
        <ul className={ul}>
          <li>
            Email:{" "}
            <a href={`mailto:${site.email}`} className="text-accent underline-offset-2 hover:underline">
              {site.email}
            </a>
          </li>
          <li>
            Phone:{" "}
            <a href={site.phoneHref} className="text-accent underline-offset-2 hover:underline">
              {site.phone}
            </a>
          </li>
        </ul>
      </article>
    </section>
  );
}
