import { ASSET_TYPES, OBJECTIVES, SITE_COUNTS } from "@/data/site";

// Contact details plus a few quick questions about the park. Labels match the
// GHL contact custom fields the booking writes to.
const input =
  "w-full rounded-lg border border-white/10 bg-surface px-4 py-3 text-sm text-ink outline-none transition focus:border-accent-deep";
const label = "mb-1.5 block font-mono text-xs uppercase tracking-wide text-ink-dim";

function Text({ id, text, type = "text", autoComplete, required = true }: { id: string; text: string; type?: string; autoComplete?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className={label}>
        {text}
        {!required && <span className="normal-case tracking-normal text-ink-dim/60"> (optional)</span>}
      </label>
      <input id={id} name={id} type={type} required={required} autoComplete={autoComplete} className={input} />
    </div>
  );
}

function Select({ id, text, options, required = false }: { id: string; text: string; options: readonly string[]; required?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className={label}>
        {text}
        {!required && <span className="normal-case tracking-normal text-ink-dim/60"> (optional)</span>}
      </label>
      <select id={id} name={id} required={required} defaultValue="" className={`${input} appearance-none`}>
        <option value="" disabled={required}>
          Select...
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function QualifierFields() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Text id="firstName" text="First Name" autoComplete="given-name" />
        <Text id="lastName" text="Last Name" autoComplete="family-name" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Text id="email" text="Email" type="email" autoComplete="email" />
        <Text id="phone" text="Mobile Phone" type="tel" autoComplete="tel" />
      </div>
      <Text id="parkName" text="Park Name" autoComplete="organization" required={false} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select id="assetType" text="What Type Of Property" options={ASSET_TYPES} required />
        <Select id="siteCount" text="Number Of Sites" options={SITE_COUNTS} />
      </div>
      <Select id="objective" text="Your Main Goal" options={OBJECTIVES} />
      <div>
        <label htmlFor="message" className={label}>
          Anything we should know?
          <span className="normal-case tracking-normal text-ink-dim/60"> (optional)</span>
        </label>
        <textarea id="message" name="message" rows={3} className={input} />
      </div>
      {/* Honeypot: hidden from people, filled by bots. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="company_website">Company website</label>
        <input id="company_website" name="company_website" tabIndex={-1} autoComplete="off" />
      </div>
    </div>
  );
}
